"""Offline Indian buyback experiment. One row is a chart entry, never a receipt."""
from pathlib import Path
from statistics import mean, median
from math import isclose
import json
import re
from catboost import CatBoostRegressor

root = Path(__file__).resolve().parent
data = json.loads((root / 'buyback-bands.json').read_text())
if (data['market'], data['currency'], data['boundaries']) != (
        'IN', 'INR', [10000, 15000, 20000, 30000, 45000, 60000]):
    raise ValueError('Unexpected price scale')


def rows(period, expected):
    bands = period['bands']
    if period['period'] != expected or len(bands) != 7 or any(
            len(b) != 3 or len(set(b)) != 3 for b in bands):
        raise ValueError('Check the seller column against the report')
    return [(model, band, expected) for band, models in enumerate(bands) for model in models]


def features(name, period):
    # Model number is only ordered within a family. No assumed unit age,
    # launch price, capacity, condition, sales volume or fabricated INR label.
    family = name.split()[0]
    number = re.search(r'\d+', name)
    generation = int(number[0]) if number and 'SE' not in name else 0
    if name in ('iPhone X', 'iPhone XR'):
        generation = 10
    return [family, generation if family == 'iPhone' else 0,
            generation if family == 'Galaxy' else 0,
            int(' Pro' in name or ' Ultra' in name), int(' Max' in name),
            int(' Mini' in name), period]


def fit(entries):
    reg = CatBoostRegressor(iterations=100, depth=4, learning_rate=.08,
                            loss_function='RMSE', random_seed=42, thread_count=1,
                            one_hot_max_size=10, allow_writing_files=False, verbose=False)
    return reg.fit([features(m, t) for m, _, t in entries],
                   [b for _, b, _ in entries], cat_features=[0, 6])


def metrics(entries, predictions):
    pairs = [(b, float(p)) for (_, b, _), p in zip(entries, predictions, strict=True)]
    # Use nearest band (ties to even) for hits and report raw distance as well.
    errors = [abs(b - round(p)) for b, p in pairs]
    return dict(meanAbsoluteBandError=round(mean(errors), 3),
                unroundedMeanAbsoluteBandError=round(mean(abs(b-p) for b, p in pairs), 3),
                exact=sum(e == 0 for e in errors), withinOne=sum(e <= 1 for e in errors))


def main():
    past = rows(data['periods'][0], '2024')
    later = rows(data['periods'][1], 'H1 2025')
    # Forward test before refitting. This measures accuracy on published rankings,
    # not on all sellers or on unseen individual payouts.
    predicted = fit(past).predict([features(m, t) for m, _, t in later])
    fallback = median(b for _, b, _ in past)
    baseline = [median([b for n, b, _ in past if m == n] or [fallback]) for m, _, _ in later]
    report = dict(source=data['source'], target=data['target'], algorithm='CatBoost 1.2.10',
                  trainPeriod='2024', testPeriod='H1 2025', trainEntries=len(past),
                  testEntries=len(later), model=metrics(later, predicted),
                  previousModelMedian=metrics(later, baseline),
                  constantMedian=metrics(later, [fallback]*len(later)),
                  refitEntries=len(past+later), distinctModels=len({m for m, _, _ in past+later}),
                  individualPayments=0, servePredictions=False)
    print(report)
    final = fit(past+later)
    out = root.parent / 'imports'
    out.mkdir(exist_ok=True)
    final.save_model(str(out / 'buyback-bands.cbm'))
    # Commit a portable offline model, excluding per-run IDs, timestamps and paths.
    portable = root.parent / 'models' / 'offline-buyback.json'
    final.save_model(str(out / 'buyback-bands.json'), format='json')
    artifact = json.loads((out / 'buyback-bands.json').read_text())
    artifact.pop('model_info')
    portable.write_text(json.dumps(artifact, separators=(',', ':'))+'\n')
    loaded = CatBoostRegressor().load_model(str(portable), format='json')
    samples = [features(m, t) for m, _, t in past+later]
    if not all(isclose(a, b, abs_tol=1e-9) for a, b in zip(
            final.predict(samples), loaded.predict(samples), strict=True)):
        raise ValueError('Portable model predictions changed on reload')
    (root / 'buyback-evaluation.json').write_text(json.dumps(report, indent=2)+'\n')


if __name__ == '__main__':
    main()
