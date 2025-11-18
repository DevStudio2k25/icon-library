const iconGrid = document.getElementById('iconGrid');
const searchInput = document.getElementById('searchInput');
const iconCount = document.getElementById('iconCount');

let allIcons = [];
let filteredIcons = [];
let currentPage = 1;
const iconsPerPage = 24;

// Automatically fetch all icon names from the icons folder
async function loadIcons() {
    // Method 1: Check if ICONS_LIST is already loaded (from icons-data.js)
    if (typeof ICONS_LIST !== 'undefined' && ICONS_LIST.length > 0) {
        allIcons = ICONS_LIST;
        filteredIcons = allIcons;
        displayPage();
        return;
    }
    
    // Method 2: Try Python server API
    try {
        const response = await fetch('/api/icons');
        if (response.ok) {
            allIcons = await response.json();
            filteredIcons = allIcons;
            displayPage();
            return;
        }
    } catch (error) {
        console.log('Python API not available, trying PHP...');
    }
    
    // Method 3: Try PHP script
    try {
        const response = await fetch('get-icons.php');
        if (response.ok) {
            allIcons = await response.json();
            filteredIcons = allIcons;
            displayPage();
            return;
        }
    } catch (error) {
        console.log('PHP not available, trying directory listing...');
    }
    
    // Method 4: Try to read icons directly from folder
    try {
        const response = await fetch('icons/');
        const text = await response.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(text, 'text/html');
        const links = doc.querySelectorAll('a');
        
        allIcons = Array.from(links)
            .map(link => link.getAttribute('href'))
            .filter(href => href && href.endsWith('.svg'))
            .map(href => href.replace('.svg', ''));
        
        if (allIcons.length > 0) {
            filteredIcons = allIcons;
            displayPage();
            return;
        }
    } catch (error) {
        console.log('Directory listing not available');
    }
    
    // Last fallback: Show error message
    iconGrid.innerHTML = '<div class="no-results">Unable to load icons automatically.<br><br>Run: <code>node generate-icons-list.js</code> then reload</div>';
    iconCount.textContent = '0 icons';
}

function displayPage() {
    const totalPages = Math.ceil(filteredIcons.length / iconsPerPage);
    const startIndex = (currentPage - 1) * iconsPerPage;
    const endIndex = startIndex + iconsPerPage;
    const iconsToShow = filteredIcons.slice(startIndex, endIndex);
    
    displayIcons(iconsToShow);
    updatePagination(totalPages);
    
    // Update count
    iconCount.textContent = `${filteredIcons.length} icon${filteredIcons.length !== 1 ? 's' : ''} (Page ${currentPage} of ${totalPages})`;
}

function displayIcons(icons) {
    iconGrid.innerHTML = '';
    
    if (icons.length === 0) {
        iconGrid.innerHTML = '<div class="no-results">No icons found</div>';
        return;
    }
    
    icons.forEach(iconName => {
        const card = document.createElement('div');
        card.className = 'icon-card';
        card.innerHTML = `
            <div class="icon-wrapper">
                <img src="icons/${iconName}.svg" alt="${iconName}" onerror="this.style.display='none'">
            </div>
            <div class="icon-name">${iconName}</div>
        `;
        
        card.addEventListener('click', () => {
            navigator.clipboard.writeText(iconName);
            showToast(`Copied: ${iconName}`);
        });
        
        iconGrid.appendChild(card);
    });
}

function updatePagination(totalPages) {
    let paginationDiv = document.getElementById('pagination');
    if (!paginationDiv) {
        paginationDiv = document.createElement('div');
        paginationDiv.id = 'pagination';
        paginationDiv.className = 'pagination';
        document.querySelector('.container').appendChild(paginationDiv);
    }
    
    paginationDiv.innerHTML = '';
    
    if (totalPages <= 1) return;
    
    // Previous button
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '← Previous';
    prevBtn.className = 'page-btn';
    prevBtn.disabled = currentPage === 1;
    prevBtn.onclick = () => {
        if (currentPage > 1) {
            currentPage--;
            displayPage();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };
    paginationDiv.appendChild(prevBtn);
    
    // Page numbers
    const maxButtons = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);
    
    if (endPage - startPage < maxButtons - 1) {
        startPage = Math.max(1, endPage - maxButtons + 1);
    }
    
    if (startPage > 1) {
        const firstBtn = createPageButton(1);
        paginationDiv.appendChild(firstBtn);
        if (startPage > 2) {
            const dots = document.createElement('span');
            dots.textContent = '...';
            dots.className = 'page-dots';
            paginationDiv.appendChild(dots);
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = createPageButton(i);
        paginationDiv.appendChild(pageBtn);
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            const dots = document.createElement('span');
            dots.textContent = '...';
            dots.className = 'page-dots';
            paginationDiv.appendChild(dots);
        }
        const lastBtn = createPageButton(totalPages);
        paginationDiv.appendChild(lastBtn);
    }
    
    // Next button
    const nextBtn = document.createElement('button');
    nextBtn.textContent = 'Next →';
    nextBtn.className = 'page-btn';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.onclick = () => {
        if (currentPage < totalPages) {
            currentPage++;
            displayPage();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };
    paginationDiv.appendChild(nextBtn);
}

function createPageButton(pageNum) {
    const btn = document.createElement('button');
    btn.textContent = pageNum;
    btn.className = 'page-btn' + (pageNum === currentPage ? ' active' : '');
    btn.onclick = () => {
        currentPage = pageNum;
        displayPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    return btn;
}

function showToast(message) {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 2rem;
        right: 2rem;
        background: hsl(222.2 47.4% 11.2%);
        color: white;
        padding: 0.75rem 1.25rem;
        border-radius: 0.5rem;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
}

searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    filteredIcons = allIcons.filter(icon => icon.toLowerCase().includes(query));
    currentPage = 1;
    displayPage();
});

loadIcons();
