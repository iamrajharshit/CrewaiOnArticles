import os
from flask import Flask, render_template, request, jsonify
from crew_agents import ArticleCrewManager
import markdown
import threading

app = Flask(__name__)
app.config['SECRET_KEY'] = os.urandom(24)

# Initialize CrewAI manager
try:
    crew_manager = ArticleCrewManager()
except Exception as e:
    print(f"Error initializing CrewAI manager: {e}")
    crew_manager = None

# Store for ongoing tasks
active_tasks = {}

@app.route('/')
def index():
    """Main application page"""
    return render_template('index.html')

@app.route('/generate', methods=['POST'])
def generate_article():
    """Generate article endpoint"""
    try:
        data = request.get_json()
        topic = data.get('topic', '').strip()
        
        if not topic:
            return jsonify({
                'success': False,
                'error': 'Topic is required'
            }), 400
        
        if not crew_manager:
            return jsonify({
                'success': False,
                'error': 'CrewAI manager not initialized. Please check your API key.'
            }), 500
        
        # Generate task ID
        import time
        task_id = f"task_{int(time.time())}"
        
        # Mark task as started
        active_tasks[task_id] = {
            'status': 'processing',
            'topic': topic
        }
        
        # Run article generation in background thread
        def generate_in_background():
            try:
                result = crew_manager.generate_article(topic)
                active_tasks[task_id] = {
                    'status': 'completed',
                    'topic': topic,
                    'result': result
                }
            except Exception as e:
                active_tasks[task_id] = {
                    'status': 'failed',
                    'topic': topic,
                    'error': str(e)
                }
        
        thread = threading.Thread(target=generate_in_background)
        thread.start()
        
        return jsonify({
            'success': True,
            'task_id': task_id,
            'message': 'Article generation started'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/task/<task_id>', methods=['GET'])
def get_task_status(task_id):
    """Get task status"""
    if task_id not in active_tasks:
        return jsonify({
            'success': False,
            'error': 'Task not found'
        }), 404
    
    task = active_tasks[task_id]
    
    response = {
        'success': True,
        'status': task['status'],
        'topic': task['topic']
    }
    
    if task['status'] == 'completed':
        result = task['result']
        # Convert markdown to HTML for display
        html_content = markdown.markdown(result['content'], extensions=['extra'])
        response['article'] = {
            'id': result['id'],
            'topic': result['topic'],
            'content': result['content'],
            'html_content': html_content,
            'created_at': result['created_at'],
            'status': result['status']
        }
        # Clean up completed task
        del active_tasks[task_id]
    elif task['status'] == 'failed':
        response['error'] = task.get('error', 'Unknown error')
        # Clean up failed task
        del active_tasks[task_id]
    
    return jsonify(response)

@app.route('/articles', methods=['GET'])
def list_articles():
    """List all generated articles"""
    try:
        if not crew_manager:
            return jsonify({
                'success': False,
                'error': 'CrewAI manager not initialized'
            }), 500
        
        articles = crew_manager.get_articles()
        return jsonify({
            'success': True,
            'articles': articles
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/article/<article_id>', methods=['GET'])
def get_article(article_id):
    """Get specific article"""
    try:
        if not crew_manager:
            return jsonify({
                'success': False,
                'error': 'CrewAI manager not initialized'
            }), 500
        
        article = crew_manager.get_article(article_id)
        
        if not article:
            return jsonify({
                'success': False,
                'error': 'Article not found'
            }), 404
        
        # Convert markdown to HTML
        html_content = markdown.markdown(article['content'], extensions=['extra'])
        article['html_content'] = html_content
        
        return jsonify({
            'success': True,
            'article': article
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'crew_manager_initialized': crew_manager is not None,
        'active_tasks': len(active_tasks)
    })

if __name__ == '__main__':
    print("Starting Article Generator Web App...")
    print("Make sure you have set your GEMINI_API_KEY in the .env file")
    print("Access the app at: http://localhost:5000")
    
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    )