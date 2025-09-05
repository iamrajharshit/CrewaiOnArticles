# AI Article Generator

A web application that uses CrewAI and Google's Gemini model to research and write articles on any topic.

## Features

- AI-powered content planning, writing, and editing
- Clean web interface built with HTML, CSS, and JavaScript
- Flask backend for API endpoints
- Gemini Pro integration for high-quality content generation
- JSON-based data handling
- Responsive design

## Setup Instructions

### Prerequisites

- Python 3.10+
- UV package manager
- Google Gemini API key

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd article_generator
```

2. Install dependencies using UV:
```bash
uv sync
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Add your Gemini API key to the `.env` file:
```bash
GEMINI_API_KEY=your_actual_api_key_here
```

### Running the Application

Start the Flask server using UV:
```bash
uv run python app.py
```

The application will be available at `http://localhost:5000`

## Usage

1. Open your browser and navigate to `http://localhost:5000`
2. Enter a topic you want to write an article about
3. Click "Generate Article" 
4. Wait for the AI agents to plan, write, and edit your article
5. View the generated article with proper formatting

## Project Structure

- `app.py` - Flask application and API routes
- `crew_agents/` - CrewAI agents and tasks configuration
- `static/` - CSS and JavaScript files
- `templates/` - HTML templates
- `output/articles/` - Generated articles storage

## API Endpoints

- `GET /` - Main application page
- `POST /generate` - Generate article endpoint
- `GET /articles` - List generated articles
- `GET /article/<id>` - Get specific article

## Dependencies

- CrewAI 0.67.1 - Multi-agent framework
- LangChain Google GenAI 1.0.10 - Gemini integration
- Flask 3.0.0 - Web framework
- Python-dotenv 1.0.0 - Environment management