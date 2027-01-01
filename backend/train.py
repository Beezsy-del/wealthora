"""Build monthly phone curves from the Kaggle used-handheld-device-data ZIP."""
import csv, io, json, sys, zipfile
from pathlib import Path
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error

with zipfile.ZipFile(sys.argv[1]) as archive:
    rows = list(csv.DictReader(io.TextIOWrapper(archive.open(next(n for n in archive.namelist() if n.endswith('.csv'))))))
X = np.array([[float(r['normalized_new_price']), int(r['days_used'])] for r in rows])
y = np.array([float(r['normalized_used_price']) for r in rows])
if not np.isfinite(X).all() or not np.isfinite(y).all() or X[:,1].min()<0:
    raise ValueError('Invalid phone observations')
train, test = train_test_split(np.arange(len(y)), random_state=42, test_size=.2)
forest = RandomForestRegressor(n_estimators=100, min_samples_leaf=25, random_state=42,
                               monotonic_cst=[1,-1])
forest.fit(X[train], y[train])
baseline = RandomForestRegressor(n_estimators=100, min_samples_leaf=25, random_state=42, monotonic_cst=[1])
baseline.fit(X[train,:1],y[train])
report = dict(price_only_mae=float(mean_absolute_error(y[test],baseline.predict(X[test,:1]))),
              days=[int(X[train,1].min()),int(X[train,1].max())],train=len(train), test=len(test),
              mae=float(mean_absolute_error(y[test],forest.predict(X[test]))),
              median_mae=float(np.abs(y[test]-np.median(y[train])).mean()))
print(report)
if report['mae'] >= min(report['median_mae'],report['price_only_mae']):
    raise ValueError("Model failed baseline check")
# The source has normalized scores, no INR. Use score changes as a demo
# log-price proxy only. Export 3 tiers, never extrapolate the forest.
curves = []
for price in np.quantile(X[train,0], [.2,.5,.8]):
    pred = forest.predict([[price,np.clip(round(i*365/12),*report["days"])] for i in range(37)])
    curves.append(np.exp(pred-pred[0]).round(5).tolist())
Path(__file__).with_name('curves.json').write_text(json.dumps(dict(report=report,curves=curves),indent=2))
