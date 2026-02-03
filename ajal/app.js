const API_BASE = 'https://dummyjson.com/recipes';
let currentPage = 0;
let currentLimit = 12;
let currentSkip = 0;
let totalRecipes = 0;
let allTags = [];


const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const tagFilter = document.getElementById('tagFilter');
const mealTypeFilter = document.getElementById('mealTypeFilter');
const sortBy = document.getElementById('sortBy');
const clearFilters = document.getElementById('clearFilters');
const recipesGrid = document.getElementById('recipesGrid');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const pagination = document.getElementById('pagination');
const recipeModal = document.getElementById('recipeModal');
const closeModal = document.getElementById('closeModal');
const modalContent = document.getElementById('modalContent');


document.addEventListener('DOMContentLoaded', () => {
    loadTags();
    loadRecipes();
    
    
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    tagFilter.addEventListener('change', loadRecipes);
    mealTypeFilter.addEventListener('change', loadRecipes);
    sortBy.addEventListener('change', loadRecipes);
    clearFilters.addEventListener('click', clearAllFilters);
    
    closeModal.addEventListener('click', () => {
        recipeModal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === recipeModal) {
            recipeModal.style.display = 'none';
        }
    });
});


async function loadTags() {
    try {
        const response = await fetch(`${API_BASE}/tags`);
        const tags = await response.json();
        allTags = tags;
        
        tags.forEach(tag => {
            const option = document.createElement('option');
            option.value = tag;
            option.textContent = tag;
            tagFilter.appendChild(option);
        });
    } catch (err) {
        console.error('Error loading tags:', err);
    }
}


async function loadRecipes() {
    showLoading();
    hideError();
    
    try {
        let url = API_BASE;
        const params = new URLSearchParams();
        
        
        if (searchInput.value.trim()) {
            url = `${API_BASE}/search`;
            params.append('q', searchInput.value.trim());
        }
        
        if (tagFilter.value) {
            url = `${API_BASE}/tag/${tagFilter.value}`;
        }
        
        if (mealTypeFilter.value) {
            url = `${API_BASE}/meal-type/${mealTypeFilter.value.toLowerCase()}`;
        }
        
        params.append('limit', currentLimit);
        params.append('skip', currentSkip);
        
        if (sortBy.value) {
            params.append('sortBy', sortBy.value);
            params.append('order', 'asc');
        }
        
        if (params.toString()) {
            url += `?${params.toString()}`;
        }
        
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch recipes');
        
        const data = await response.json();
        totalRecipes = data.total || data.recipes?.length || 0;
        const recipes = data.recipes || [];
        
        displayRecipes(recipes);
        displayPagination();
        hideLoading();
    } catch (err) {
        hideLoading();
        showError('Failed to load recipes. Please try again.');
        console.error('Error loading recipes:', err);
    }
}


function displayRecipes(recipes) {
    if (recipes.length === 0) {
        recipesGrid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: white; font-size: 1.2rem; padding: 40px;">No recipes found. Try a different search or filter.</div>';
        return;
    }
    
    recipesGrid.innerHTML = recipes.map(recipe => `
        <div class="recipe-card" onclick="showRecipeDetails(${recipe.id})">
            <img src="${recipe.image}" alt="${recipe.name}" class="recipe-image" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
            <div class="recipe-info">
                <h3 class="recipe-name">${recipe.name}</h3>
                <div class="recipe-meta">
                    <span>⏱️ ${recipe.prepTimeMinutes + recipe.cookTimeMinutes} min</span>
                    <span>👥 ${recipe.servings} servings</span>
                    <span>🔥 ${recipe.caloriesPerServing} cal</span>
                    <span class="rating">⭐ ${recipe.rating} (${recipe.reviewCount})</span>
                </div>
                <div class="recipe-meta">
                    <span>🍽️ ${recipe.cuisine}</span>
                    <span>📊 ${recipe.difficulty}</span>
                </div>
                <div class="recipe-tags">
                    ${recipe.tags.slice(0, 3).map(tag => `<span class="tag">${tag}</span>`).join('')}
                </div>
            </div>
        </div>
    `).join('');
}


async function showRecipeDetails(recipeId) {
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/${recipeId}`);
        if (!response.ok) throw new Error('Failed to fetch recipe details');
        
        const recipe = await response.json();
        
        modalContent.innerHTML = `
            <img src="${recipe.image}" alt="${recipe.name}" class="modal-recipe-image" onerror="this.src='https://via.placeholder.com/800x400?text=No+Image'">
            <h2 class="modal-recipe-name">${recipe.name}</h2>
            
            <div class="modal-recipe-details">
                <div class="detail-item">
                    <div class="detail-label">Prep Time</div>
                    <div class="detail-value">${recipe.prepTimeMinutes} min</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Cook Time</div>
                    <div class="detail-value">${recipe.cookTimeMinutes} min</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Servings</div>
                    <div class="detail-value">${recipe.servings}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Calories</div>
                    <div class="detail-value">${recipe.caloriesPerServing}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Difficulty</div>
                    <div class="detail-value">${recipe.difficulty}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">Rating</div>
                    <div class="detail-value">⭐ ${recipe.rating} (${recipe.reviewCount})</div>
                </div>
            </div>
            
            <div class="modal-section">
                <h3>📋 Ingredients</h3>
                <ul class="ingredients-list">
                    ${recipe.ingredients.map(ingredient => `<li>${ingredient}</li>`).join('')}
                </ul>
            </div>
            
            <div class="modal-section">
                <h3>👨‍🍳 Instructions</h3>
                <ol class="instructions-list">
                    ${recipe.instructions.map(instruction => `<li>${instruction}</li>`).join('')}
                </ol>
            </div>
            
            <div class="modal-section">
                <h3>🏷️ Tags</h3>
                <div class="recipe-tags">
                    ${recipe.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                </div>
            </div>
            
            <div class="modal-section">
                <h3>🍽️ Meal Type</h3>
                <div class="recipe-tags">
                    ${recipe.mealType.map(meal => `<span class="tag">${meal}</span>`).join('')}
                </div>
            </div>
        `;
        
        recipeModal.style.display = 'block';
        hideLoading();
    } catch (err) {
        hideLoading();
        showError('Failed to load recipe details.');
        console.error('Error loading recipe details:', err);
    }
}


function handleSearch() {
    currentSkip = 0;
    currentPage = 0;
    loadRecipes();
}


function clearAllFilters() {
    searchInput.value = '';
    tagFilter.value = '';
    mealTypeFilter.value = '';
    sortBy.value = '';
    currentSkip = 0;
    currentPage = 0;
    loadRecipes();
}


function displayPagination() {
    const totalPages = Math.ceil(totalRecipes / currentLimit);
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    pagination.innerHTML = `
        <button ${currentPage === 0 ? 'disabled' : ''} onclick="previousPage()">Previous</button>
        <span style="color: white; padding: 10px 20px; display: flex; align-items: center;">
            Page ${currentPage + 1} of ${totalPages}
        </span>
        <button ${currentPage >= totalPages - 1 ? 'disabled' : ''} onclick="nextPage()">Next</button>
    `;
}


function nextPage() {
    currentPage++;
    currentSkip = currentPage * currentLimit;
    loadRecipes();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function previousPage() {
    if (currentPage > 0) {
        currentPage--;
        currentSkip = currentPage * currentLimit;
        loadRecipes();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}


function showLoading() {
    loading.style.display = 'block';
    recipesGrid.innerHTML = '';
}

function hideLoading() {
    loading.style.display = 'none';
}

function showError(message) {
    error.textContent = message;
    error.style.display = 'block';
}

function hideError() {
    error.style.display = 'none';
}
