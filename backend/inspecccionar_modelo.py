import joblib
from pathlib import Path

ruta = Path(__file__).resolve().parent / "modelo_random_forest_proedu_90.joblib"
obj = joblib.load(ruta)


def mostrar(nombre, m):
    print(f"\n== {nombre}: {type(m).__name__}")
    if hasattr(m, "feature_names_in_"):
        print("Columnas esperadas:", list(m.feature_names_in_))
    if hasattr(m, "n_features_in_"):
        print("Número de columnas:", m.n_features_in_)
    if hasattr(m, "classes_"):
        print("Clases:", list(m.classes_))
    if hasattr(m, "named_steps"):                      # si es un Pipeline
        for n, paso in m.named_steps.items():
            mostrar(f"paso '{n}'", paso)
    if hasattr(m, "transformers_"):                    # si es un ColumnTransformer
        for n, t, cols in m.transformers_:
            print(f"  transformador '{n}': {type(t).__name__}, columnas = {cols}")


if isinstance(obj, dict):                              # a veces se guarda {"modelo": ..., "columnas": ...}
    print("Es un diccionario con las llaves:", list(obj.keys()))
    for k, v in obj.items():
        if hasattr(v, "predict"):
            mostrar(k, v)
        else:
            print(f"\n== {k}:", v)
else:
    mostrar("modelo", obj)