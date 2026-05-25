import os
import json
import numpy as np
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau
from sklearn.model_selection import train_test_split

# --------------------------------------------------
# CONFIG
# --------------------------------------------------
DATA_DIR = "./data/plantdisease"
MODEL_PATH = "./models/disease_classifier.h5"
LABELS_PATH = "./models/disease_labels.json"
IMG_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = int(os.getenv("TRAIN_EPOCHS", "50"))
FINE_TUNE_EPOCHS = int(os.getenv("FINE_TUNE_EPOCHS", "20"))
LEARNING_RATE = 0.001

# --------------------------------------------------
# GPU SETUP
# --------------------------------------------------
gpus = tf.config.list_physical_devices("GPU")
if gpus:
    print(f"Found {len(gpus)} GPU(s): {[gpu.name for gpu in gpus]}")
    for gpu in gpus:
        try:
            tf.config.experimental.set_memory_growth(gpu, True)
        except Exception as exc:
            print(f"Could not enable memory growth for {gpu.name}: {exc}")
else:
    print("No GPU detected. Training will run on CPU.")

# --------------------------------------------------
# DATA PREPARATION
# --------------------------------------------------
print("Loading dataset...")

train_datagen = ImageDataGenerator(
    rescale=1./255,
    rotation_range=40,
    width_shift_range=0.2,
    height_shift_range=0.2,
    shear_range=0.2,
    zoom_range=0.2,
    horizontal_flip=True,
    validation_split=0.2  # 80-20 split
)

train_generator = train_datagen.flow_from_directory(
    DATA_DIR,
    target_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='training'
)

val_generator = train_datagen.flow_from_directory(
    DATA_DIR,
    target_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    class_mode='categorical',
    subset='validation'
)

# Save class labels
class_labels = {v: k for k, v in train_generator.class_indices.items()}
with open(LABELS_PATH, 'w') as f:
    json.dump(class_labels, f, indent=2)

print(f"Found {len(class_labels)} disease classes")
print(f"Training samples: {train_generator.samples}")
print(f"Validation samples: {val_generator.samples}")

# --------------------------------------------------
# MODEL ARCHITECTURE (Transfer Learning)
# --------------------------------------------------
print("Building model...")

base_model = MobileNetV2(
    input_shape=(*IMG_SIZE, 3),
    include_top=False,
    weights='imagenet'
)
base_model.trainable = False  # Freeze base model

model = keras.Sequential([
    base_model,
    layers.GlobalAveragePooling2D(),
    layers.Dense(256, activation='relu'),
    layers.Dropout(0.5),
    layers.Dense(len(class_labels), activation='softmax')
])

model.compile(
    optimizer=keras.optimizers.Adam(learning_rate=LEARNING_RATE),
    loss='categorical_crossentropy',
    metrics=['accuracy', keras.metrics.TopKCategoricalAccuracy(k=3, name='top_3_accuracy')]
)

model.summary()

# --------------------------------------------------
# CALLBACKS
# --------------------------------------------------
callbacks = [
    EarlyStopping(monitor='val_loss', patience=10, restore_best_weights=True),
    ReduceLROnPlateau(monitor='val_loss', factor=0.5, patience=5, min_lr=1e-7)
]

# --------------------------------------------------
# TRAINING
# --------------------------------------------------
print("Training model...")

history = model.fit(
    train_generator,
    epochs=EPOCHS,
    validation_data=val_generator,
    callbacks=callbacks,
    verbose=1
)

# --------------------------------------------------
# FINE-TUNING (Optional)
# --------------------------------------------------
print("Fine-tuning...")
base_model.trainable = True

# Freeze all layers except last 20
for layer in base_model.layers[:-20]:
    layer.trainable = False

model.compile(
    optimizer=keras.optimizers.Adam(learning_rate=LEARNING_RATE/10),
    loss='categorical_crossentropy',
    metrics=['accuracy', keras.metrics.TopKCategoricalAccuracy(k=3)]
)

history_fine = model.fit(
    train_generator,
    epochs=FINE_TUNE_EPOCHS,
    validation_data=val_generator,
    callbacks=callbacks,
    verbose=1
)

# --------------------------------------------------
# SAVE MODEL
# --------------------------------------------------
model.save(MODEL_PATH)
print(f"Model saved to {MODEL_PATH}")

# --------------------------------------------------
# EVALUATION
# --------------------------------------------------
val_loss, val_acc, val_top3 = model.evaluate(val_generator)
print(f"\nValidation Accuracy: {val_acc*100:.2f}%")
print(f"Top-3 Accuracy: {val_top3*100:.2f}%")