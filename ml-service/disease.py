import json
import numpy as np
from PIL import Image
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras.layers import DepthwiseConv2D
import io
from functools import lru_cache
from pathlib import Path

# --------------------------------------------------
# LOAD MODEL & LABELS
# --------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "disease_classifier.h5"
LABELS_PATH = BASE_DIR / "models" / "disease_labels.json"


def _compat_depthwise_from_config(cls, config):
    config = dict(config)
    config.pop('groups', None)
    return cls(**config)


DepthwiseConv2D.from_config = classmethod(_compat_depthwise_from_config)


@lru_cache(maxsize=1)
def get_model():
    return keras.models.load_model(MODEL_PATH, compile=False)


@lru_cache(maxsize=1)
def get_class_labels():
    with open(LABELS_PATH, 'r', encoding='utf-8') as f:
        return json.load(f)

# Disease treatments database
TREATMENTS = {
    "Apple___Apple_scab": {
        "severity": "medium",
        "organic": ["Remove infected leaves", "Apply neem oil spray"],
        "chemical": ["Mancozeb fungicide", "Captan spray"],
        "prevention": ["Choose resistant varieties", "Improve air circulation"]
    },
    "Tomato___Late_blight": {
        "severity": "high",
        "organic": ["Remove infected plants immediately", "Copper-based fungicide"],
        "chemical": ["Chlorothalonil", "Mancozeb"],
        "prevention": ["Avoid overhead watering", "Use certified disease-free seeds"]
    },
    # Add all 38 classes...
    "default": {
        "severity": "unknown",
        "organic": ["Isolate affected plants", "Consult local agricultural extension"],
        "chemical": ["Consult agronomist for diagnosis"],
        "prevention": ["Maintain proper spacing", "Regular monitoring"]
    }
}


def get_fallback_result(error_message: str | None = None):
    return {
        "disease": "Leaf disease analysis unavailable",
        "confidence": 0.0,
        "top_3": [
            {
                "disease": "Leaf disease analysis unavailable",
                "confidence": 0.0,
            }
        ],
        "treatment": TREATMENTS["default"],
        "fallback": True,
        "error": error_message,
    }

# --------------------------------------------------
# PREDICTION FUNCTION
# --------------------------------------------------
def predict_disease(image_bytes: bytes):
    """
    Predict plant disease from image bytes
    
    Returns:
        {
            "disease": str,
            "confidence": float,
            "top_3": [{"disease": str, "confidence": float}, ...],
            "treatment": {...}
        }
    """
    try:
        # Load and preprocess image
        img = Image.open(io.BytesIO(image_bytes))
        img = img.convert('RGB')
        img = img.resize((224, 224))
        img_array = np.array(img) / 255.0
        img_array = np.expand_dims(img_array, axis=0)

        # Predict
        predictions = get_model().predict(img_array)[0]
        class_labels = get_class_labels()

        # Get top 3
        top_3_idx = np.argsort(predictions)[-3:][::-1]
        top_3 = [
            {
                "disease": class_labels[str(idx)],
                "confidence": float(predictions[idx])
            }
            for idx in top_3_idx
        ]

        # Get treatment for top prediction
        disease_name = top_3[0]["disease"]
        treatment = TREATMENTS.get(disease_name, TREATMENTS["default"])

        return {
            "disease": disease_name,
            "confidence": top_3[0]["confidence"],
            "top_3": top_3,
            "treatment": treatment
        }
    except Exception as exc:
        print(f"Disease model fallback: {exc}")
        return get_fallback_result(str(exc))