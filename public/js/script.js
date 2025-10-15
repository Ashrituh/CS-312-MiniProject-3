document.addEventListener('DOMContentLoaded', function() {
    
    const blogsLink = document.getElementById('blogs-link');
    if (blogsLink) {
        blogsLink.addEventListener('click', function(e) {
            e.preventDefault();
            const blogsSection = document.getElementById('blogs-section');
            if (blogsSection) {
                blogsSection.scrollIntoView({ 
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    }
    
    const blogForm = document.querySelector('.blog-form');
    if (blogForm) {
        blogForm.addEventListener('submit', function(e) {
            const requiredFields = blogForm.querySelectorAll('[required]');
            let isValid = true;
            
            requiredFields.forEach(field => {
                if (!field.value.trim()) {
                    isValid = false;
                    field.style.borderColor = '#ef4444';
                }
            });
            
            if (!isValid) {
                e.preventDefault();
                alert('Please fill in all required fields.');
            }
        });
    }
    
    const deleteButtons = document.querySelectorAll('.btn-delete');
    deleteButtons.forEach(btn => {
        btn.addEventListener('click', function(e) {
            const confirmed = confirm('Are you sure you want to delete this blog post?');
            if (!confirmed) {
                e.preventDefault();
            }
        });
    });
});