"""
تبدیل مدل RandomForest به JSON برای استفاده در مرورگر
"""
import joblib
import json
import numpy as np

# بارگذاری مدل

def get_bundle():
    try:
        return joblib.load("arrhythmia_model.pkl")
    except FileNotFoundError as error:
        print('❌', error)
        exit()

bundle = get_bundle()
model = bundle["model"]
scaler = bundle["scaler"]
features = bundle["features"]

def tree_to_dict(tree):
    """تبدیل یک DecisionTree به دیکشنری ساده"""
    t = tree.tree_
    return {
        "feature": t.feature.tolist(),      # ایندکس ویژگی هر گره
        "threshold": t.threshold.tolist(),  # آستانه هر گره
        "children_left": t.children_left.tolist(),
        "children_right": t.children_right.tolist(),
        "value": t.value.reshape(-1).tolist(),  # مقدار برگ
    }

forest_json = {
    "features": features,
    "mean": scaler.mean_.tolist(),
    "scale": scaler.scale_.tolist(),
    "n_classes": int(model.n_classes_),
    "classes": model.classes_.tolist(),
    "estimators": [],
    "n_estimators": len(model.estimators_),
}

for est in model.estimators_:
    forest_json["estimators"].append(tree_to_dict(est))

with open("../model.json", "w", encoding="utf-8") as f:
    json.dump(forest_json, f)

print("✅ File model.json has been Created.")
print("   Number of trees:", forest_json["n_estimators"])
print("   Approximate file size:", round(len(json.dumps(forest_json)) / 1024, 1), "kb")