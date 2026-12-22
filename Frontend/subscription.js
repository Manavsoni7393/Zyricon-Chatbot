function selectPlan(planName) {
    // Save in Local Storage
    localStorage.setItem('zyricon_subscription_plan', planName);
    
    // Alert confirmation
    alert(`Success! Your account has been updated to the ${planName} Plan.`);
    
    // Redirect to main chat interface
    window.location.href = 'index.html';
}

function goToMain() {
    window.location.href = 'index.html';
}

// Highlight current plan card on load
document.addEventListener('DOMContentLoaded', () => {
    const currentPlan = localStorage.getItem('zyricon_subscription_plan') || 'Free';
    
    // Reset highlights first
    document.querySelectorAll('.plan-card').forEach(card => {
        card.classList.remove('active-tier');
    });
    
    // Highlight matching card if preferred
    const activeCardId = `card${currentPlan}`;
    const activeCard = document.getElementById(activeCardId);
    if (activeCard) {
        activeCard.style.borderColor = '#39C56A'; // Outline active plan in green border
        const selectBtn = activeCard.querySelector('.btn-select-plan');
        if (selectBtn) {
            selectBtn.textContent = 'Current Plan';
            selectBtn.disabled = true;
            selectBtn.style.opacity = '0.7';
            selectBtn.style.cursor = 'default';
            selectBtn.style.backgroundColor = 'rgba(57, 197, 106, 0.1)';
            selectBtn.style.color = '#39C56A';
            selectBtn.style.borderColor = '#39C56A';
        }
    }
});
