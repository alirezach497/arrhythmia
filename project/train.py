import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
import joblib

# ------------------------------------------------------------
# 1) بارگذاری دیتاست
# ------------------------------------------------------------
FILE_PATH = "arrhythmia_dataset.csv"
def read_dataset():
    try:
        return pd.read_csv(FILE_PATH)
    except FileNotFoundError as error:
        print('❌', error)
        exit()

df = read_dataset()

print("=" * 60)
print("Dataset is uploaded .")
print("Total number of rows :", len(df))
print("=" * 60)

# ------------------------------------------------------------
# 2) انتخاب 8 ویژگی مهم
# ------------------------------------------------------------
# این 8 ویژگی از نظر پزشکی و تحلیل داده مهم‌ترین هستند:
#   1. heart_rate        - ضربان قلب
#   2. pr_interval       - فاصله PR
#   3. qrs_duration      - مدت QRS
#   4. qt_interval       - فاصله QT
#   5. rr_variability    - تغییرپذیری RR
#   6. st_elevation      - ارتفاع قطعه ST
#   7. t_wave_inversion  - معکوس شدن موج T
#   8. lf_hf_ratio       - نسبت LF/HF
FEATURES = [
    "heart_rate",
    "pr_interval",
    "qrs_duration",
    "qt_interval",
    "rr_variability",
    "st_elevation",
    "t_wave_inversion",
    "lf_hf_ratio",
]

X = df[FEATURES].apply(pd.to_numeric, errors="coerce")
y = pd.to_numeric(df["arrhythmia"], errors="coerce")

# حذف ردیف‌های خالی
mask = X.notna().all(axis=1) & y.notna()
X = X[mask]
y = y[mask].astype(int)

print(f"Features used ({len(FEATURES)} items):", FEATURES)
print("Number of valid rows:", len(X))
print("Class distribution arrhythmia:\n", y.value_counts())

# ------------------------------------------------------------
# 3) تقسیم داده
# ------------------------------------------------------------
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"\nTrain: {X_train.shape[0]} | Test: {X_test.shape[0]}")

# ------------------------------------------------------------
# 4) نرمال‌سازی
# ------------------------------------------------------------
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

# ------------------------------------------------------------
# 5) آموزش مدل
# ------------------------------------------------------------
model = RandomForestClassifier(
    n_estimators=200,
    max_depth=8,
    random_state=42,
    class_weight="balanced",
)
model.fit(X_train_scaled, y_train)

# ------------------------------------------------------------
# 6) ارزیابی
# ------------------------------------------------------------
y_pred = model.predict(X_test_scaled)
acc = accuracy_score(y_test, y_pred)

print("\n" + "=" * 60)
print("Evaluation result on the test data:")
print("Accuracy:", round(acc, 4))
print("\nClassification Report:\n")
print(classification_report(y_test, y_pred, digits=4))
print("=" * 60)

# ------------------------------------------------------------
# 7) ذخیره مدل و metadata
# ------------------------------------------------------------
# یک فایل JSON کوچک حاوی اطلاعات مورد نیاز برای مرورگر
import json

meta = {
    "features": FEATURES,
    "mean": scaler.mean_.tolist(),
    "scale": scaler.scale_.tolist(),
}

with open("../model_meta.json", "w", encoding="utf-8") as f:
    json.dump(meta, f, ensure_ascii=False, indent=2)

# ذخیره مدل با joblib (برای استفاده در پایتون)
joblib.dump(
    {"model": model, "scaler": scaler, "features": FEATURES},
    "arrhythmia_model.pkl",
)

print("\n✅ Output files have been created.")
print("   - arrhythmia_model.pkl (Model + Normalizer + Feature List)")
print("   - model_meta.json       (Information for use in JavaScript()")