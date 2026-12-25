import uvicorn
from bootstrap.app import create_app
from config.app import app_config

app = create_app()

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=app_config.APP_HOST,
        port=app_config.APP_PORT,
        reload=app_config.APP_DEBUG,
    )
