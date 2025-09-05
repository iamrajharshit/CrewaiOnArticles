// Main JavaScript for AI Article Generator

class ArticleGenerator {
    constructor() {
        this.currentTaskId = null;
        this.progressInterval = null;
        this.progressSteps = ['step-planning', 'step-writing', 'step-editing'];
        this.currentStepIndex = 0;
        
        this.initializeElements();
        this.attachEventListeners();
        this.loadPreviousArticles();
    }
    
    initializeElements() {
        // Input elements
        this.topicInput = document.getElementById('topic-input');
        this.generateBtn = document.getElementById('generate-btn');
        
        // Progress elements
        this.progressSection = document.getElementById('progress-section');
        this.progressTopic = document.getElementById('progress-topic');
        
        // Article elements
        this.articleSection = document.getElementById('article-section');
        this.articleTopic = document.getElementById('article-topic');
        this.articleDate = document.getElementById('article-date');
        this.articleContent = document.getElementById('article-content');
        
        // Action buttons
        this.copyBtn = document.getElementById('copy-btn');
        this.downloadBtn = document.getElementById('download-btn');
        
        // History elements
        this.articlesList = document.getElementById('articles-list');
        
        // Error elements
        this.errorMessage = document.getElementById('error-message');
        this.errorText = document.getElementById('error-text');
    }
    
    attachEventListeners() {
        // Generate button
        this.generateBtn.addEventListener('click', () => this.generateArticle());
        
        // Enter key on topic input
        this.topicInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !this.generateBtn.disabled) {
                this.generateArticle();
            }
        });
        
        // Copy button
        this.copyBtn.addEventListener('click', () => this.copyArticle());
        
        // Download button
        this.downloadBtn.addEventListener('click', () => this.downloadArticle());
        
        // Input validation
        this.topicInput.addEventListener('input', () => this.validateInput());
    }
    
    validateInput() {
        const topic = this.topicInput.value.trim();
        const isValid = topic.length > 0 && topic.length <= 200;
        
        if (topic.length > 200) {
            this.showError('Topic must be less than 200 characters');
        } else if (this.errorMessage && !this.errorMessage.classList.contains('hidden')) {
            this.hideError();
        }
        
        return isValid;
    }
    
    async generateArticle() {
        const topic = this.topicInput.value.trim();
        
        if (!this.validateInput()) {
            this.showError('Please enter a valid topic (1-200 characters)');
            return;
        }
        
        try {
            this.startGeneration(topic);
            
            const response = await fetch('/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ topic: topic })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Failed to start article generation');
            }
            
            if (data.success && data.task_id) {
                this.currentTaskId = data.task_id;
                this.startProgressMonitoring();
            } else {
                throw new Error('Invalid response from server');
            }
            
        } catch (error) {
            console.error('Error generating article:', error);
            this.showError(`Generation failed: ${error.message}`);
            this.resetUI();
        }
    }
    
    startGeneration(topic) {
        // Hide previous results and errors
        this.hideError();
        this.articleSection.classList.add('hidden');
        
        // Show progress section
        this.progressSection.classList.remove('hidden');
        this.progressSection.classList.add('fade-in');
        this.progressTopic.textContent = `Topic: ${topic}`;
        
        // Disable input
        this.generateBtn.disabled = true;
        this.topicInput.disabled = true;
        
        // Reset progress steps
        this.currentStepIndex = 0;
        this.progressSteps.forEach(stepId => {
            const step = document.getElementById(stepId);
            step.classList.remove('active', 'completed');
        });
        
        // Start first step
        this.updateProgressStep();
    }
    
    startProgressMonitoring() {
        this.progressInterval = setInterval(() => {
            this.checkTaskStatus();
        }, 2000);
        
        // Also start visual progress animation
        this.startProgressAnimation();
    }
    
    startProgressAnimation() {
        const animationInterval = setInterval(() => {
            if (this.currentStepIndex < this.progressSteps.length - 1) {
                // Complete current step
                const currentStep = document.getElementById(this.progressSteps[this.currentStepIndex]);
                currentStep.classList.remove('active');
                currentStep.classList.add('completed');
                
                // Move to next step
                this.currentStepIndex++;
                this.updateProgressStep();
            } else {
                clearInterval(animationInterval);
            }
        }, 8000); // Change step every 8 seconds
    }
    
    updateProgressStep() {
        if (this.currentStepIndex < this.progressSteps.length) {
            const step = document.getElementById(this.progressSteps[this.currentStepIndex]);
            step.classList.add('active');
        }
    }
    
    async checkTaskStatus() {
        if (!this.currentTaskId) return;
        
        try {
            const response = await fetch(`/task/${this.currentTaskId}`);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Failed to check task status');
            }
            
            if (data.status === 'completed') {
                this.handleTaskCompletion(data.article);
            } else if (data.status === 'failed') {
                throw new Error(data.error || 'Article generation failed');
            }
            // If still processing, continue monitoring
            
        } catch (error) {
            console.error('Error checking task status:', error);
            this.showError(`Status check failed: ${error.message}`);
            this.resetUI();
        }
    }
    
    handleTaskCompletion(article) {
        // Stop monitoring
        if (this.progressInterval) {
            clearInterval(this.progressInterval);
            this.progressInterval = null;
        }
        
        // Complete all progress steps
        this.progressSteps.forEach(stepId => {
            const step = document.getElementById(stepId);
            step.classList.remove('active');
            step.classList.add('completed');
        });
        
        // Hide progress section after a short delay
        setTimeout(() => {
            this.progressSection.classList.add('hidden');
            this.displayArticle(article);
        }, 1500);
        
        // Reset input
        this.generateBtn.disabled = false;
        this.topicInput.disabled = false;
        this.topicInput.value = '';
        
        // Refresh articles list
        this.loadPreviousArticles();
    }
    
    displayArticle(article) {
        // Populate article data
        this.articleTopic.textContent = `Topic: ${article.topic}`;
        this.articleDate.textContent = `Generated: ${this.formatDate(article.created_at)}`;
        this.articleContent.innerHTML = article.html_content;
        
        // Store raw content for copy/download
        this.currentArticleContent = article.content;
        this.currentArticleTopic = article.topic;
        
        // Show article section
        this.articleSection.classList.remove('hidden');
        this.articleSection.classList.add('fade-in');
        
        // Scroll to article
        this.articleSection.scrollIntoView({ behavior: 'smooth' });
    }
    
    async loadPreviousArticles() {
        try {
            const response = await fetch('/articles');
            const data = await response.json();
            
            if (response.ok && data.success) {
                this.displayArticlesList(data.articles);
            } else {
                console.warn('Failed to load previous articles:', data.error);
                this.displayEmptyState();
            }
        } catch (error) {
            console.error('Error loading articles:', error);
            this.displayEmptyState();
        }
    }
    
    displayArticlesList(articles) {
        if (!articles || articles.length === 0) {
            this.displayEmptyState();
            return;
        }
        
        const articlesHtml = articles
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, 10) // Show only last 10 articles
            .map(article => this.createArticleItemHtml(article))
            .join('');
        
        this.articlesList.innerHTML = articlesHtml;
        
        // Attach click listeners
        this.articlesList.querySelectorAll('.article-item').forEach(item => {
            item.addEventListener('click', () => {
                const articleId = item.dataset.articleId;
                this.loadArticle(articleId);
            });
        });
    }
    
    createArticleItemHtml(article) {
        const preview = this.stripHtml(article.content).substring(0, 150) + '...';
        const date = this.formatDate(article.created_at);
        
        return `
            <div class="article-item" data-article-id="${article.id}">
                <h4>${this.escapeHtml(article.topic)}</h4>
                <div class="article-item-meta">
                    <span>Generated: ${date}</span>
                    <span>Status: ${article.status}</span>
                </div>
                <div class="article-item-preview">${this.escapeHtml(preview)}</div>
            </div>
        `;
    }
    
    displayEmptyState() {
        this.articlesList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-file-alt"></i>
                <p>No articles generated yet. Create your first article above!</p>
            </div>
        `;
    }
    
    async loadArticle(articleId) {
        try {
            const response = await fetch(`/article/${articleId}`);
            const data = await response.json();
            
            if (response.ok && data.success) {
                this.displayArticle(data.article);
            } else {
                this.showError('Failed to load article');
            }
        } catch (error) {
            console.error('Error loading article:', error);
            this.showError('Failed to load article');
        }
    }
    
    async copyArticle() {
        if (!this.currentArticleContent) {
            this.showError('No article content to copy');
            return;
        }
        
        try {
            await navigator.clipboard.writeText(this.currentArticleContent);
            this.showSuccess('Article copied to clipboard!');
            
            // Temporarily change button text
            const originalText = this.copyBtn.innerHTML;
            this.copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
            this.copyBtn.style.background = 'linear-gradient(135deg, #48bb78 0%, #38a169 100%)';
            
            setTimeout(() => {
                this.copyBtn.innerHTML = originalText;
                this.copyBtn.style.background = '';
            }, 2000);
            
        } catch (error) {
            console.error('Error copying to clipboard:', error);
            this.showError('Failed to copy article');
        }
    }
    
    downloadArticle() {
        if (!this.currentArticleContent || !this.currentArticleTopic) {
            this.showError('No article content to download');
            return;
        }
        
        const filename = `${this.sanitizeFilename(this.currentArticleTopic)}.md`;
        const content = this.currentArticleContent;
        
        const blob = new Blob([content], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showSuccess('Article downloaded successfully!');
    }
    
    showError(message) {
        this.errorText.textContent = message;
        this.errorMessage.classList.remove('hidden');
        this.errorMessage.classList.add('fade-in');
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            this.hideError();
        }, 5000);
    }
    
    hideError() {
        this.errorMessage.classList.add('hidden');
        this.errorMessage.classList.remove('fade-in');
    }
    
    showSuccess(message) {
        // Create or update success message element
        let successMessage = document.querySelector('.success-message');
        if (!successMessage) {
            successMessage = document.createElement('div');
            successMessage.className = 'success-message';
            this.errorMessage.parentNode.insertBefore(successMessage, this.errorMessage);
        }
        
        successMessage.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        `;
        successMessage.classList.remove('hidden');
        successMessage.classList.add('fade-in');
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            successMessage.classList.add('hidden');
            successMessage.classList.remove('fade-in');
        }, 3000);
    }
    
    resetUI() {
        // Stop progress monitoring
        if (this.progressInterval) {
            clearInterval(this.progressInterval);
            this.progressInterval = null;
        }
        
        // Hide progress section
        this.progressSection.classList.add('hidden');
        
        // Re-enable input
        this.generateBtn.disabled = false;
        this.topicInput.disabled = false;
        
        // Clear current task
        this.currentTaskId = null;
    }
    
    // Utility functions
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    stripHtml(html) {
        const div = document.createElement('div');
        div.innerHTML = html;
        return div.textContent || div.innerText || '';
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    sanitizeFilename(filename) {
        return filename
            .replace(/[^a-zA-Z0-9\s-_]/g, '')
            .replace(/\s+/g, '_')
            .toLowerCase()
            .substring(0, 50);
    }
}

// Health check functionality
class HealthChecker {
    constructor() {
        this.checkInterval = null;
        this.startHealthCheck();
    }
    
    startHealthCheck() {
        // Check immediately
        this.checkHealth();
        
        // Then check every 5 minutes
        this.checkInterval = setInterval(() => {
            this.checkHealth();
        }, 5 * 60 * 1000);
    }
    
    async checkHealth() {
        try {
            const response = await fetch('/health');
            const data = await response.json();
            
            if (!response.ok || data.status !== 'healthy') {
                console.warn('Application health check failed:', data);
            }
        } catch (error) {
            console.warn('Health check failed:', error);
        }
    }
    
    stop() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
        }
    }
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize main application
    window.articleGenerator = new ArticleGenerator();
    window.healthChecker = new HealthChecker();
    
    console.log('AI Article Generator initialized successfully');
});