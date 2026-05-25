from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

# Existing imports
from predict import predict_crop, predict_yield

# NEW import
from disease import predict_disease

app = FastAPI(title="Smart Farming ML API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Lock down in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------
# EXISTING ENDPOINTS (keep as-is)
# --------------------------------------------------
class CropFeatures(BaseModel):
    N: float
    P: float
    K: float
    temperature: float
    humidity: float
    ph: float
    rainfall: float

@app.post("/predict")
async def crop_recommendation(features: CropFeatures):
    """Existing crop recommendation endpoint"""
    return predict_crop(features.dict())

@app.post("/yield")
async def yield_prediction(data: dict):
    """Existing yield prediction endpoint"""
    return predict_yield(data)

# --------------------------------------------------
# NEW: DISEASE DETECTION ENDPOINT
# --------------------------------------------------
@app.post("/disease")
async def disease_detection(file: UploadFile = File(...)):
    """
    Upload plant leaf image to detect disease
    
    Accepts: JPG, PNG, JPEG
    Max size: 10MB (configure in Render)
    """
    # Validate file type
    if file.content_type not in ["image/jpeg", "image/png", "image/jpg"]:
        raise HTTPException(status_code=400, detail="Only JPG/PNG images allowed")
    
    # Read image bytes
    image_bytes = await file.read()
    
    # Predict
    try:
        result = predict_disease(image_bytes)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

# --------------------------------------------------
# HEALTH CHECK
# --------------------------------------------------
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "services": {
            "crop_recommender": "ready",
            "yield_predictor": "ready",
            "disease_detector": "ready"
        }
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)