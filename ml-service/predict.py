def predict_crop(features):
    return {"crop": None, "yield": None, "features": features}


def predict_yield(data):
    return {"yield": None, "data": data}


def predict(features):
    return predict_crop(features)
