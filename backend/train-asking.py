"""Fit a finite catalogue of asking prices. Use only anonymous Indian ads."""
from collections import defaultdict
from statistics import median, mean
from pathlib import Path
import json
import math
from catboost import CatBoostRegressor

groups = defaultdict(list)
seen = set()
for row in json.loads(Path('imports/asks.json').read_text()):
    assert row['id'] not in seen and 0 < row['inr'] < 1000000
    seen.add(row['id'])
    key = tuple(row[k] for k in ('kind', 'brand', 'model', 'spec'))
    groups[key].append(row)
# Never serve an unsupported combination or train on a one-off price.
groups = {key: sorted(rows, key=lambda r: r['id'])
          for key, rows in sorted(groups.items()) if len(rows) >= 5}
train, test = [], []
for key, rows in groups.items():
    n = max(1, round(len(rows) / 5))
    train.extend((key, r['inr']) for r in rows[n:])
    test.extend((key, r['inr']) for r in rows[:n])
if len(test) < 30:
    raise ValueError('Not enough distinct listings for evaluation')


def fit(data):
    model = CatBoostRegressor(loss_function='MAE', iterations=160, depth=5,
                              learning_rate=.07, one_hot_max_size=100,
                              random_seed=42, thread_count=1, verbose=False,
                              allow_writing_files=False)
    return model.fit([list(k) for k, _ in data], [math.log(y) for _, y in data],
                     cat_features=[0, 1, 2, 3])


def metrics(predictions):
    errors = [abs(p-y) for p, (_, y) in zip(predictions, test, strict=True)]
    return dict(maeINR=round(mean(errors)), medianErrorPct=round(100*median(
        e/y for e, (_, y) in zip(errors, test)), 1))


pred = fit(train).predict([list(k) for k, _ in test])
baseline = [median(y for k, y in train if k == key) for key, _ in test]
report = dict(source='OLX India', target='asking INR', algorithm='CatBoost 1.2.10',
              checked=max(r['checked'] for rows in groups.values() for r in rows),
              rows=len(train)+len(test), heldOut=len(test),
              model=metrics(map(math.exp, pred)), median=metrics(baseline))
print(report, len(groups))
# Evaluate the final model on every supported input at build time.
# No native Python model runtime or seller-level data is shipped to Vercel.
final = fit(train+test)
final.save_model('imports/asking.cbm')
outputs = final.predict(list(map(list, groups)))
report['estimates'] = [dict(kind=k[0], brand=k[1], model=k[2], spec=k[3],
                            count=len(groups[k]), inr=round(math.exp(p)))
                       for k, p in zip(groups, outputs)]
Path('backend/asking-model.json').write_text(json.dumps(report, indent=2)+'\n')
