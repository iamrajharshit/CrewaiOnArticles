import os
import json
from datetime import datetime
from crewai import Agent, Task, Crew, LLM
from langchain_google_genai import ChatGoogleGenerativeAI
from dotenv import load_dotenv

class ArticleCrewManager:
    def __init__(self):
        load_dotenv()
        self.api_key = os.getenv("GEMINI_API_KEY")
        
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY not found in environment variables")
        
        # Initialize Gemini LLM
        # ...
        self.gemini_llm = LLM(
            api_key=self.api_key,
            model="gemini/gemini-2.5-flash",
            temperature=0.1
        )

        # self.gemini_llm = ChatGoogleGenerativeAI(
        #     model="models/gemini-2.5-flash",
        #     google_api_key=self.api_key,
        #     temperature=0.1
        # )
        
        self._setup_agents()
        self._setup_tasks()
    
    def _setup_agents(self):
        """Initialize all agents with LLM configuration"""
        
        self.planner = Agent(
            role="Content Planner",
            goal="Plan engaging and factually accurate content on {topic}",
            backstory="You're working on planning a blog article "
                      "about the topic: {topic}. "
                      "You collect information that helps the "
                      "audience learn something "
                      "and make informed decisions. "
                      "Your work is the basis for "
                      "the Content Writer to write an article on this topic.",
            allow_delegation=False,
            verbose=True,
            llm=self.gemini_llm
        )

        self.writer = Agent(
            role="Content Writer",
            goal="Write insightful and factually accurate "
                 "opinion piece about the topic: {topic}",
            backstory="You're working on writing "
                      "a new opinion piece about the topic: {topic}. "
                      "You base your writing on the work of "
                      "the Content Planner, who provides an outline "
                      "and relevant context about the topic. "
                      "You follow the main objectives and "
                      "direction of the outline, "
                      "as provided by the Content Planner. "
                      "You also provide objective and impartial insights "
                      "and back them up with information "
                      "provided by the Content Planner. "
                      "You acknowledge in your opinion piece "
                      "when your statements are opinions "
                      "as opposed to objective statements.",
            allow_delegation=False,
            verbose=True,
            llm=self.gemini_llm
        )

        self.editor = Agent(
            role="Editor",
            goal="Edit a given blog post to align with "
                 "the writing style of the organization.",
            backstory="You are an editor who receives a blog post "
                      "from the Content Writer. "
                      "Your goal is to review the blog post "
                      "to ensure that it follows journalistic best practices, "
                      "provides balanced viewpoints "
                      "when providing opinions or assertions, "
                      "and also avoids major controversial topics "
                      "or opinions when possible.",
            allow_delegation=False,
            verbose=True,
            llm=self.gemini_llm
        )

    def _setup_tasks(self):
        """Initialize all tasks"""
        
        self.plan_task = Task(
            description=(
                "1. Prioritize the latest trends, key players, "
                    "and noteworthy news on {topic}.\n"
                "2. Identify the target audience, considering "
                    "their interests and pain points.\n"
                "3. Develop a detailed content outline including "
                    "an introduction, key points, and a call to action.\n"
                "4. Include SEO keywords and relevant data or sources."
            ),
            expected_output="A comprehensive content plan document "
                "with an outline, audience analysis, "
                "SEO keywords, and resources.",
            agent=self.planner,
        )

        self.write_task = Task(
            description=(
                "1. Use the content plan to craft a compelling "
                    "blog post on {topic}.\n"
                "2. Incorporate SEO keywords naturally.\n"
                "3. Sections/Subtitles are properly named "
                    "in an engaging manner.\n"
                "4. Ensure the post is structured with an "
                    "engaging introduction, insightful body, "
                    "and a summarizing conclusion.\n"
                "5. Proofread for grammatical errors and "
                    "alignment with the brand's voice.\n"
            ),
            expected_output="A well-written blog post "
                "in markdown format, ready for publication, "
                "each section should have 2 or 3 paragraphs.",
            agent=self.writer,
        )

        self.edit_task = Task(
            description=("Proofread the given blog post for "
                         "grammatical errors and "
                         "alignment with the brand's voice. "
                         "Ensure the content is engaging, accurate, "
                         "and follows proper structure."),
            expected_output="A polished, well-written blog post in markdown format, "
                            "ready for publication, "
                            "each section should have 2 or 3 paragraphs.",
            agent=self.editor
        )

    def generate_article(self, topic):
        """Generate article using the crew"""
        try:
            crew = Crew(
                agents=[self.planner, self.writer, self.editor],
                tasks=[self.plan_task, self.write_task, self.edit_task],
                verbose=True
            )
            
            # Execute the crew
            result = crew.kickoff(inputs={"topic": topic})
            
            # Save article with metadata
            article_data = {
                "id": datetime.now().strftime("%Y%m%d_%H%M%S"),
                "topic": topic,
                "content": str(result),
                "created_at": datetime.now().isoformat(),
                "status": "completed"
            }
            
            # Ensure output directory exists
            os.makedirs("output/articles", exist_ok=True)
            
            # Save as JSON
            filename = f"output/articles/{article_data['id']}.json"
            with open(filename, 'w', encoding='utf-8') as f:
                json.dump(article_data, f, indent=2, ensure_ascii=False)
            
            return article_data
            
        except Exception as e:
            print(f"Error during crew execution: {e}")
            error_data = {
                "id": datetime.now().strftime("%Y%m%d_%H%M%S"),
                "topic": topic,
                "content": "",
                "created_at": datetime.now().isoformat(),
                "status": "failed",
                "error": str(e)
            }
            return error_data

    def get_articles(self):
        """Get list of all generated articles"""
        articles = []
        articles_dir = "output/articles"
        
        if os.path.exists(articles_dir):
            for filename in os.listdir(articles_dir):
                if filename.endswith('.json'):
                    filepath = os.path.join(articles_dir, filename)
                    try:
                        with open(filepath, 'r', encoding='utf-8') as f:
                            article = json.load(f)
                            articles.append({
                                "id": article["id"],
                                "topic": article["topic"],
                                "created_at": article["created_at"],
                                "status": article.get("status", "unknown")
                            })
                    except Exception as e:
                        print(f"Error loading article {filename}: {e}")
        
        # Sort by creation date (newest first)
        articles.sort(key=lambda x: x["created_at"], reverse=True)
        return articles

    def get_article(self, article_id):
        """Get specific article by ID"""
        filepath = f"output/articles/{article_id}.json"
        
        if os.path.exists(filepath):
            try:
                with open(filepath, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except Exception as e:
                print(f"Error loading article {article_id}: {e}")
        
        return None