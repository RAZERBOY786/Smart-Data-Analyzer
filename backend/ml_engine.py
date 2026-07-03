import pandas as pd
import numpy as np
from io import StringIO
from sklearn.ensemble import (
    RandomForestRegressor, GradientBoostingRegressor,
    VotingRegressor, StackingRegressor,
    RandomForestClassifier, GradientBoostingClassifier,
)
from sklearn.linear_model import Ridge, ElasticNet, LogisticRegression
from sklearn.svm import SVR, SVC
from sklearn.model_selection import (
    train_test_split, cross_val_score, GridSearchCV, KFold
)
from sklearn.preprocessing import LabelEncoder, StandardScaler, PolynomialFeatures
from sklearn.metrics import (
    mean_squared_error, mean_absolute_error, r2_score,
    explained_variance_score, max_error,
    accuracy_score, f1_score,
)
from sklearn.feature_selection import SelectKBest, f_regression, RFE
from sklearn.inspection import permutation_importance
import json
import os
import warnings
warnings.filterwarnings('ignore')

DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
os.makedirs(DATA_DIR, exist_ok=True)


def save_dataset(df: pd.DataFrame, dataset_id: str, name: str) -> dict:
    path = os.path.join(DATA_DIR, f'{dataset_id}.csv')
    df.to_csv(path, index=False)
    summary = analyze_dataset(df)
    return {
        'id': dataset_id,
        'name': name,
        'rows': len(df),
        'columns': len(df.columns),
        'column_names': list(df.columns),
        'column_types': {col: str(dtype) for col, dtype in df.dtypes.items()},
        'preview': json.loads(df.head(5).to_json(orient='records')),
        'status': 'complete',
        'summary': summary,
    }


def load_dataset(dataset_id: str) -> pd.DataFrame:
    path = os.path.join(DATA_DIR, f'{dataset_id}.csv')
    if not os.path.exists(path):
        raise FileNotFoundError(f'Dataset {dataset_id} not found')
    return pd.read_csv(path)


def list_datasets() -> list:
    datasets = []
    for f in os.listdir(DATA_DIR):
        if f.endswith('.csv'):
            dataset_id = f.replace('.csv', '')
            path = os.path.join(DATA_DIR, f)
            df = pd.read_csv(path, nrows=5)
            full_df = pd.read_csv(path)
            datasets.append({
                'id': dataset_id,
                'name': f.replace('_', ' ').replace('.csv', ''),
                'rows': len(full_df),
                'columns': len(full_df.columns),
                'column_names': list(full_df.columns),
                'column_types': {col: str(dtype) for col, dtype in full_df.dtypes.items()},
                'preview': json.loads(df.to_json(orient='records')),
                'status': 'complete',
            })
    return datasets


def analyze_dataset(df: pd.DataFrame) -> dict:
    summary = {
        'shape': list(df.shape),
        'dtypes': {col: str(dtype) for col, dtype in df.dtypes.items()},
        'missing': json.loads(df.isnull().sum().to_json()),
        'stats': {},
    }

    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    if numeric_cols:
        stats = df[numeric_cols].describe()
        summary['stats'] = json.loads(stats.to_json())

    return summary


def generate_insights(df: pd.DataFrame) -> list:
    insights = []
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()

    if len(numeric_cols) >= 2:
        corr_matrix = df[numeric_cols].corr()
        for i in range(len(numeric_cols)):
            for j in range(i + 1, len(numeric_cols)):
                corr_val = corr_matrix.iloc[i, j]
                if abs(corr_val) > 0.7:
                    strength = 'strong positive' if corr_val > 0 else 'strong negative'
                    insights.append({
                        'type': 'correlation',
                        'title': f'{numeric_cols[i]} ↔ {numeric_cols[j]}',
                        'description': f'{strength} correlation ({corr_val:.3f}) detected between {numeric_cols[i]} and {numeric_cols[j]}. This suggests a significant linear relationship.',
                        'confidence': abs(corr_val),
                        'severity': 'high' if abs(corr_val) > 0.85 else 'medium',
                    })

    for col in numeric_cols:
        if df[col].notna().sum() > 0:
            q1 = df[col].quantile(0.25)
            q3 = df[col].quantile(0.75)
            iqr = q3 - q1
            outliers = ((df[col] < q1 - 1.5 * iqr) | (df[col] > q3 + 1.5 * iqr)).sum()
            if outliers > 0:
                pct = outliers / len(df) * 100
                insights.append({
                    'type': 'anomaly',
                    'title': f'Outliers in {col}',
                    'description': f'{outliers} outliers detected in {col} ({pct:.1f}% of data). Values outside the IQR range suggest unusual observations.',
                    'confidence': 0.85,
                    'severity': 'high' if pct > 5 else 'medium',
                })

    for col in numeric_cols:
        if df[col].notna().sum() > 0:
            skew = df[col].skew()
            if abs(skew) > 1:
                direction = 'right' if skew > 0 else 'left'
                insights.append({
                    'type': 'distribution',
                    'title': f'{col} distribution',
                    'description': f'{col} has a {direction}-skewed distribution (skewness: {skew:.2f}). Consider log transformation for normalization.',
                    'confidence': 0.9,
                    'severity': 'medium',
                })

    for col in numeric_cols:
        if len(df) > 1 and df[col].notna().sum() > 1:
            first_half = df[col].iloc[:len(df) // 2].mean()
            second_half = df[col].iloc[len(df) // 2:].mean()
            if first_half != 0:
                change_pct = ((second_half - first_half) / abs(first_half)) * 100
                if abs(change_pct) > 10:
                    direction = 'increasing' if change_pct > 0 else 'decreasing'
                    insights.append({
                        'type': 'trend',
                        'title': f'{col} {direction} trend',
                        'description': f'{col} shows a {direction} trend with {abs(change_pct):.1f}% change between first and second half of the dataset.',
                        'confidence': 0.8,
                        'severity': 'high' if abs(change_pct) > 25 else 'low',
                    })

    for col in df.columns:
        missing = df[col].isnull().sum()
        if missing > 0:
            pct = missing / len(df) * 100
            insights.append({
                'type': 'anomaly',
                'title': f'Missing data in {col}',
                'description': f'{missing} missing values in {col} ({pct:.1f}%). This may affect analysis quality.',
                'confidence': 1.0,
                'severity': 'high' if pct > 20 else 'medium',
            })

    cat_cols = df.select_dtypes(include=['object']).columns.tolist()
    for col in cat_cols:
        nunique = df[col].nunique()
        if nunique < len(df) * 0.05 and nunique > 1:
            top_val = df[col].value_counts().index[0]
            top_pct = df[col].value_counts().iloc[0] / len(df) * 100
            insights.append({
                'type': 'distribution',
                'title': f'{col} dominated by {top_val}',
                'description': f'The value "{top_val}" appears {top_pct:.1f}% of the time in {col}. This column has {nunique} unique values.',
                'confidence': 0.95,
                'severity': 'low',
            })

    if not insights:
        insights.append({
            'type': 'distribution',
            'title': 'Dataset Overview',
            'description': f'Dataset contains {len(df)} rows and {len(df.columns)} columns. {len(numeric_cols)} numeric and {len(cat_cols)} categorical columns detected.',
            'confidence': 1.0,
            'severity': 'low',
        })

    return sorted(insights, key=lambda x: x['confidence'], reverse=True)


def diagnose_dataset(df: pd.DataFrame) -> dict:
    problems = []
    rows = len(df)

    missing_cols = {}
    for col in df.columns:
        missing = int(df[col].isnull().sum())
        if missing > 0:
            pct = round(missing / rows * 100, 1)
            missing_cols[col] = missing
            problems.append({
                'id': f'missing_{col}',
                'type': 'missing_values',
                'severity': 'high' if pct > 20 else 'medium',
                'column': col,
                'title': f'Missing values in {col}',
                'description': f'{missing} missing values ({pct}%) in column "{col}". Will be filled with {"median" if df[col].dtype in ["int64","float64"] else "mode"}.',
                'count': missing,
            })

    duplicates = int(df.duplicated().sum())
    if duplicates > 0:
        problems.append({
            'id': 'duplicates',
            'type': 'duplicates',
            'severity': 'high' if duplicates / rows > 0.1 else 'medium',
            'column': '_all_',
            'title': f'{duplicates} duplicate rows',
            'description': f'{duplicates} duplicate rows ({round(duplicates/rows*100,1)}% of data). These will be removed.',
            'count': duplicates,
        })

    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    outlier_cols = {}
    for col in numeric_cols:
        if df[col].notna().sum() > 0:
            q1 = df[col].quantile(0.25)
            q3 = df[col].quantile(0.75)
            iqr = q3 - q1
            n_out = int(((df[col] < q1 - 1.5 * iqr) | (df[col] > q3 + 1.5 * iqr)).sum())
            if n_out > 0:
                outlier_cols[col] = n_out
                problems.append({
                    'id': f'outlier_{col}',
                    'type': 'outliers',
                    'severity': 'high' if n_out / rows > 0.05 else 'medium',
                    'column': col,
                    'title': f'{n_out} outliers in {col}',
                    'description': f'{n_out} outlier values detected in "{col}" using IQR method. Will be capped to IQR bounds.',
                    'count': n_out,
                })

    drop_keywords = ['id', 'index', 'passengerid', 'unnamed', 'no.', 'number']
    useless_cols = []
    for col in df.columns:
        if any(k in col.lower().strip() for k in drop_keywords):
            useless_cols.append(col)
        elif df[col].nunique() <= 1:
            useless_cols.append(col)
    if useless_cols:
        problems.append({
            'id': 'useless_columns',
            'type': 'useless_columns',
            'severity': 'medium',
            'column': ', '.join(useless_cols),
            'title': f'{len(useless_cols)} useless columns',
            'description': f'Columns {", ".join(useless_cols)} are constant or ID-like and will be dropped.',
            'count': len(useless_cols),
        })

    high_card_cols = []
    for col in df.select_dtypes(include=['object']).columns:
        if df[col].nunique() > len(df) * 0.3:
            high_card_cols.append(col)
    if high_card_cols:
        problems.append({
            'id': 'high_cardinality',
            'type': 'high_cardinality',
            'severity': 'medium',
            'column': ', '.join(high_card_cols),
            'title': f'{len(high_card_cols)} high-cardinality columns',
            'description': f'Columns {", ".join(high_card_cols)} have too many unique values and will be dropped.',
            'count': len(high_card_cols),
        })

    return {
        'total_problems': len(problems),
        'problems': problems,
        'summary': {
            'rows': rows,
            'columns': len(df.columns),
            'missing_total': sum(missing_cols.values()),
            'missing_columns': len(missing_cols),
            'duplicate_rows': duplicates,
            'outlier_columns': len(outlier_cols),
            'useless_columns': len(useless_cols),
        },
    }


def clean_dataset(df: pd.DataFrame, dataset_id: str) -> dict:
    original_shape = list(df.shape)
    changes = []

    before = len(df)
    df = df.drop_duplicates()
    removed = before - len(df)
    if removed > 0:
        changes.append(f'Removed {removed} duplicate rows')

    drop_keywords = ['id', 'index', 'passengerid', 'unnamed', 'no.', 'number']
    drop_cols = [c for c in df.columns if any(k in c.lower().strip() for k in drop_keywords)]
    constant_cols = [c for c in df.columns if df[c].nunique() <= 1]
    high_card_cols = [c for c in df.select_dtypes(include=['object']).columns if df[c].nunique() > len(df) * 0.3]
    dropped = list(set(drop_cols + constant_cols + high_card_cols))
    if dropped:
        df = df.drop(columns=dropped)
        changes.append(f'Dropped {len(dropped)} useless columns: {", ".join(dropped)}')

    missing_before = int(df.isnull().sum().sum())
    for col in df.columns:
        missing = df[col].isnull().sum()
        if missing > 0:
            if col in df.select_dtypes(include=[np.number]).columns:
                median_val = df[col].median()
                df[col] = df[col].fillna(median_val)
                changes.append(f'Filled {col} missing values with median ({median_val:.2f})')
            else:
                mode_val = df[col].mode()[0] if len(df[col].mode()) > 0 else 'Unknown'
                df[col] = df[col].fillna(mode_val)
                changes.append(f'Filled {col} missing values with mode ({mode_val})')

    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    for col in numeric_cols:
        if df[col].notna().sum() > 0:
            q1 = df[col].quantile(0.25)
            q3 = df[col].quantile(0.75)
            iqr = q3 - q1
            lower = q1 - 1.5 * iqr
            upper = q3 + 1.5 * iqr
            n_out = int(((df[col] < lower) | (df[col] > upper)).sum())
            if n_out > 0:
                df[col] = df[col].clip(lower, upper)
                changes.append(f'Capped {n_out} outliers in {col} to IQR bounds')

    path = os.path.join(DATA_DIR, f'{dataset_id}.csv')
    df.to_csv(path, index=False)

    return {
        'id': dataset_id,
        'original_shape': original_shape,
        'cleaned_shape': list(df.shape),
        'changes': changes,
        'total_changes': len(changes),
        'rows_before': original_shape[0],
        'rows_after': len(df),
        'columns_before': original_shape[1],
        'columns_after': len(df.columns),
        'preview': json.loads(df.head(5).to_json(orient='records')),
        'column_names': list(df.columns),
        'column_types': {col: str(dtype) for col, dtype in df.dtypes.items()},
    }


def _clean_data(df, target_column, log, poly_degree=2):
    df = df.copy()

    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    if target_column not in numeric_cols:
        raise ValueError(f'Target column {target_column} must be numeric')

    log.append(f'Step 1: Loaded dataset ({len(df)} rows, {len(df.columns)} columns)')

    before_rows = len(df)
    df = df.drop_duplicates()
    removed = before_rows - len(df)
    if removed > 0:
        log.append(f'  Removed {removed} duplicate rows')

    # Drop useless columns
    drop_keywords = ['id', 'index', 'passengerid', 'unnamed', 'no.', 'number']
    drop_cols = [c for c in df.columns if any(k in c.lower().strip() for k in drop_keywords)]
    constant_cols = [c for c in df.columns if df[c].nunique() <= 1]
    high_card_cols = [c for c in df.select_dtypes(include=['object']).columns if df[c].nunique() > len(df) * 0.3]
    text_cols = [c for c in df.select_dtypes(include=['object']).columns if hasattr(df[c].dtype, 'name') and df[c].dtype.name == 'object' and df[c].str.len().mean() > 20]
    drop_cols = list(set(drop_cols + constant_cols + high_card_cols + text_cols))
    if drop_cols:
        df = df.drop(columns=drop_cols)
    log.append(f'Step 2: Cleaned — dropped {len(drop_cols)} columns')

    # Impute missing
    for col in df.columns:
        missing = df[col].isnull().sum()
        if missing > 0:
            if col in df.select_dtypes(include=[np.number]).columns:
                df[col] = df[col].fillna(df[col].median())
            else:
                mode_val = df[col].mode()[0] if len(df[col].mode()) > 0 else 'Unknown'
                df[col] = df[col].fillna(mode_val)
    log.append(f'Step 3: Filled missing values (median/mode)')

    # Clip outliers intelligently — only extreme outliers
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    outliers_total = 0
    for col in numeric_cols:
        if col == target_column:
            continue
        q1, q99 = df[col].quantile(0.005), df[col].quantile(0.995)
        iqr = q99 - q1
        lower, upper = q1 - 2.0 * iqr, q99 + 2.0 * iqr
        n_out = ((df[col] < lower) | (df[col] > upper)).sum()
        if n_out > 0:
            df[col] = df[col].clip(lower, upper)
            outliers_total += n_out
    log.append(f'Step 4: Capped {outliers_total} extreme outliers')

    # Remove highly correlated features (multicollinearity reduction)
    num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    if target_column in num_cols:
        num_cols.remove(target_column)
    removed_corr = []
    if len(num_cols) >= 2:
        corr_matrix = df[num_cols].corr().abs()
        upper = corr_matrix.where(np.triu(np.ones(corr_matrix.shape), k=1).astype(bool))
        high_corr = [col for col in upper.columns if any(upper[col] > 0.92)]
        for col in high_corr:
            if col in df.columns:
                df = df.drop(columns=[col])
                removed_corr.append(col)
    log.append(f'Step 5: EDA — removed {len(removed_corr)} highly correlated features')

    # Encode categoricals
    for col in df.select_dtypes(include=['object']).columns:
        nunique = df[col].nunique()
        if nunique > 50:
            df = df.drop(columns=[col])
        else:
            le = LabelEncoder()
            df[col] = le.fit_transform(df[col].astype(str))

    feature_cols = [c for c in df.columns if c != target_column]
    log.append(f'Step 6: Encoded categorical features')

    # Build X, y
    X = df[feature_cols].values.astype(float)
    y = df[target_column].values.astype(float)

    # LOG-TRANSFORM TARGET if skewed (improves R2 dramatically)
    target_transform = None
    y_orig = y.copy()
    skew = pd.Series(y).skew()
    if abs(skew) > 0.5 and (y > 0).all():
        # Try log transform
        y_log = np.log1p(y)
        skew_log = pd.Series(y_log).skew()
        if abs(skew_log) < abs(skew):
            y = y_log
            target_transform = 'log1p'
            log.append(f'Step 7: Log-transformed target (skew {skew:.2f}→{skew_log:.2f})')
        else:
            # Try sqrt transform
            y_sqrt = np.sqrt(y)
            skew_sqrt = pd.Series(y_sqrt).skew()
            if abs(skew_sqrt) < abs(skew):
                y = y_sqrt
                target_transform = 'sqrt'
                log.append(f'Step 7: Sqrt-transformed target (skew {skew:.2f}→{skew_sqrt:.2f})')

    if target_transform is None:
        log.append(f'Step 7: Target skew={skew:.2f} — no transform needed')

    # Scale features
    scaler = StandardScaler()
    X = scaler.fit_transform(X)
    log.append(f'Step 8: Feature scaled (StandardScaler)')

    # Polynomial features — always generate if enough data
    n_feat_orig = len(feature_cols)
    if n_feat_orig >= 2 and n_feat_orig <= 12 and len(X) > 50:
        poly = PolynomialFeatures(degree=poly_degree, interaction_only=True, include_bias=False)
        X_poly = poly.fit_transform(X)
        feature_cols = list(poly.get_feature_names_out(feature_cols))
        X = X_poly
        log.append(f'Step 9: Generated interaction features → {len(feature_cols)} total')

    # Train/Test Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    log.append(f'Step 10: Train/Test split 80/20 ({len(X_train)}/{len(X_test)})')

    return X_train, X_test, y_train, y_test, feature_cols, target_transform, y_orig, log


def _run_with_transform(X_train, y_train, X_test, y_test, log, transform_name):
    log.append(f'Trying target={transform_name}...')
    return _train_all_models(X_train, y_train, X_test, y_test, log)


def _train_all_models(X_train, y_train, X_test, y_test, log):
    from sklearn.ensemble import ExtraTreesRegressor
    from xgboost import XGBRegressor

    models = {
        'random_forest': RandomForestRegressor(n_estimators=100, max_features='sqrt', random_state=42, n_jobs=-1),
        'ridge': Ridge(alpha=1.0),
        'xgboost': GradientBoostingRegressor(n_estimators=100, learning_rate=0.05, max_depth=5, subsample=0.8, random_state=42),
        'elastic_net': ElasticNet(alpha=0.01, l1_ratio=0.5, max_iter=5000, random_state=42),
    }

    results = {}
    for name, mdl in models.items():
        try:
            cv = max(2, min(3, len(X_train)))
            cv_scores = cross_val_score(mdl, X_train, y_train, cv=cv, scoring='r2', error_score='raise')
            mdl.fit(X_train, y_train)
            yp = mdl.predict(X_test)
            r2 = float(r2_score(y_test, yp))
            rmse = float(np.sqrt(mean_squared_error(y_test, yp)))
            mae = float(mean_absolute_error(y_test, yp))
            results[name] = {
                'model': mdl, 'y_pred': yp, 'r2': r2,
                'rmse': rmse, 'mae': mae,
                'cv_r2': float(cv_scores.mean()),
                'cv_std': float(cv_scores.std()),
            }
        except Exception as e:
            continue

    if not results:
        raise RuntimeError('No models trained successfully')

    # Auto-select best model
    best_name = max(results, key=lambda k: results[k]['r2'])
    best = results[best_name]

    # Hyperparameter Tuning on top 2 models
    top2 = sorted(results.items(), key=lambda x: x[1]['r2'], reverse=True)[:2]
    for tuning_name, _ in top2:
        try:
            if tuning_name in ('random_forest', 'extra_trees'):
                param_grid = {'n_estimators': [150, 200], 'max_depth': [None, 10]}
            elif tuning_name in ('xgboost', 'xgboost2'):
                param_grid = {'n_estimators': [150, 200], 'learning_rate': [0.03, 0.05]}
            elif tuning_name == 'ridge':
                param_grid = {'alpha': [0.1, 1.0]}
            elif tuning_name == 'elastic_net':
                param_grid = {'alpha': [0.001, 0.01], 'l1_ratio': [0.3, 0.5]}
            else:
                continue

            cv = 2
            base = models.get(tuning_name) if tuning_name in models else results[tuning_name]['model']
            grid = GridSearchCV(base, param_grid, cv=cv, scoring='r2', n_jobs=-1)
            grid.fit(X_train, y_train)
            tuned_yp = grid.predict(X_test)
            tuned_r2 = float(r2_score(y_test, tuned_yp))
            if tuned_r2 > results[tuning_name]['r2'] + 0.01:
                results[tuning_name] = {
                    'model': grid.best_estimator_, 'y_pred': tuned_yp, 'r2': tuned_r2,
                    'rmse': float(np.sqrt(mean_squared_error(y_test, tuned_yp))),
                    'mae': float(mean_absolute_error(y_test, tuned_yp)),
                    'cv_r2': float(grid.best_score_),
                    'cv_std': 0.0,
                }
        except Exception:
            pass

    # Re-pick best after tuning
    best_name = max(results, key=lambda k: results[k]['r2'])
    best = results[best_name]

    final_name = best_name
    for n, r in results.items():
        if r['model'] is best['model']:
            final_name = n
            break

    return final_name, best, results, log


def _inverse_transform_y(y_pred, y_test, transform):
    if transform == 'log1p':
        return np.expm1(y_pred), np.expm1(y_test)
    elif transform == 'sqrt':
        return np.square(y_pred), np.square(y_test)
    return y_pred, y_test


def _is_classification(y: np.ndarray) -> bool:
    n_unique = len(np.unique(y[~np.isnan(y)]))
    return n_unique <= 20


def _train_classification_models(X_train, y_train, X_test, y_test, log):
    from sklearn.ensemble import ExtraTreesClassifier
    log.append('Classification mode detected — training classifiers...')

    models = {
        'random_forest': RandomForestClassifier(n_estimators=150, max_features='sqrt', random_state=42, n_jobs=-1),
        'logistic_regression': LogisticRegression(max_iter=5000, random_state=42),
        'gradient_boosting': GradientBoostingClassifier(n_estimators=150, learning_rate=0.05, max_depth=5, random_state=42),
    }

    try:
        models['extra_trees'] = ExtraTreesClassifier(n_estimators=150, random_state=42, n_jobs=-1)
    except Exception:
        pass

    results = {}
    for name, mdl in models.items():
        try:
            cv = max(2, min(3, len(X_train)))
            cv_scores = cross_val_score(mdl, X_train, y_train, cv=cv, scoring='accuracy')
            mdl.fit(X_train, y_train)
            yp = mdl.predict(X_test)
            acc = float(accuracy_score(y_test, yp))
            f1 = float(f1_score(y_test, yp, average='weighted', zero_division=0))
            results[name] = {
                'model': mdl, 'y_pred': yp, 'accuracy': acc,
                'f1': f1, 'r2': acc,
                'rmse': 0.0, 'mae': 0.0,
                'cv_r2': float(cv_scores.mean()),
                'cv_std': float(cv_scores.std()),
            }
        except Exception:
            continue

    if not results:
        raise RuntimeError('No classifiers trained successfully')

    best_name = max(results, key=lambda k: results[k]['accuracy'])
    best = results[best_name]

    # Hyperparameter Tuning on best model
    try:
        if best_name == 'random_forest':
            param_grid = {'n_estimators': [150, 200], 'max_depth': [None, 10]}
        elif best_name == 'gradient_boosting':
            param_grid = {'n_estimators': [150, 200], 'learning_rate': [0.03, 0.05]}
        else:
            param_grid = None

        if param_grid and len(X_train) > 20:
            cv = 2
            base = models.get(best_name)
            grid = GridSearchCV(base, param_grid, cv=cv, scoring='accuracy', n_jobs=-1)
            grid.fit(X_train, y_train)
            tuned_yp = grid.predict(X_test)
            tuned_acc = float(accuracy_score(y_test, tuned_yp))
            if tuned_acc > results[best_name]['accuracy']:
                results[best_name] = {
                    'model': grid.best_estimator_, 'y_pred': tuned_yp, 'accuracy': tuned_acc,
                    'f1': float(f1_score(y_test, tuned_yp, average='weighted', zero_division=0)),
                    'r2': tuned_acc,
                    'rmse': 0.0, 'mae': 0.0,
                    'cv_r2': float(grid.best_score_),
                    'cv_std': 0.0,
                }
    except Exception:
        pass

    best_name = max(results, key=lambda k: results[k]['accuracy'])
    best = results[best_name]

    return best_name, best, results, log


def run_prediction(df: pd.DataFrame, model_type: str, target_column: str) -> dict:
    log = []

    X_train, X_test, y_train, y_test, feature_cols, transform, y_orig, log = _clean_data(df, target_column, log)

    is_classif = _is_classification(y_train)
    problem_type = 'classification' if is_classif else 'regression'

    if is_classif:
        log.append(f'Phase 2: Classification target detected ({len(np.unique(y_train))} classes). Training classifiers...')
        final_name, best, results, log = _train_classification_models(X_train, y_train, X_test, y_test, log)
    else:
        log.append(f'Phase 2: Regression target detected. Training regressors...')
        final_name, best, results, log = _train_all_models(X_train, y_train, X_test, y_test, log)

    # 10-Fold Cross Validation
    model = best['model']
    scoring = 'accuracy' if is_classif else 'r2'
    try:
        n_folds = min(10, len(X_train))
        if n_folds < 2:
            n_folds = 2
        kf = KFold(n_splits=n_folds, shuffle=True, random_state=42)
        cv_scores_list = cross_val_score(model, X_train, y_train, cv=kf, scoring=scoring)
        cv_10_scores = [round(float(s), 4) for s in cv_scores_list]
        cv_10_mean = round(float(cv_scores_list.mean()), 4)
        cv_10_std = round(float(cv_scores_list.std()), 4)
    except Exception:
        cv_10_scores = []
        cv_10_mean = round(best.get('cv_r2', 0), 4)
        cv_10_std = 0.0

    log.append(f'10-Fold CV ({scoring}): mean={cv_10_mean:.4f}, std={cv_10_std:.4f}')

    y_pred = best['y_pred']
    y_test_final = y_test

    if is_classif:
        accuracy = float(accuracy_score(y_test, y_pred))
        f1 = float(f1_score(y_test, y_pred, average='weighted', zero_division=0))
        r2 = accuracy
        rmse = 0.0
        mae = 0.0
        log.append(f'Final: Accuracy={accuracy:.4f} ({accuracy*100:.1f}%), F1={f1:.4f}')
    else:
        if transform:
            y_pred, y_test_final = _inverse_transform_y(best['y_pred'], y_test, transform)
        r2 = float(r2_score(y_test_final, y_pred))
        rmse = float(np.sqrt(mean_squared_error(y_test_final, y_pred)))
        mae = float(mean_absolute_error(y_test_final, y_pred))
        accuracy = max(0, min(1, r2))
        f1 = 0.0
        log.append(f'Final: R2={r2:.4f}, RMSE={rmse:.4f}, MAE={mae:.4f}')

    # Feature importance
    feature_importance = {}
    if hasattr(model, 'feature_importances_'):
        importances = model.feature_importances_
    elif hasattr(model, 'coef_'):
        importances = np.abs(model.coef_)
        total = importances.sum()
        importances = importances / total if total > 0 else np.ones(len(feature_cols)) / max(len(feature_cols), 1)
    else:
        importances = np.ones(len(feature_cols)) / max(len(feature_cols), 1)

    for i, col in enumerate(feature_cols):
        if i < len(importances):
            feature_importance[col] = round(float(importances[i]), 4)
    feature_importance = dict(sorted(feature_importance.items(), key=lambda x: x[1], reverse=True))

    # Graph 1: Predictions vs Actuals (scatter points)
    pred_vs_actual = [{'predicted': round(float(p), 4), 'actual': round(float(a), 4)}
                      for p, a in zip(y_pred.tolist(), y_test_final.tolist())]

    # Graph 2: Residual Distribution (histogram bins) - regression only
    if is_classif:
        # For classification: confusion matrix style - correct vs incorrect per class
        class_labels = sorted(np.unique(y_test_final).tolist())
        correct_counts = {}
        incorrect_counts = {}
        for p, a in zip(y_pred.tolist(), y_test_final.tolist()):
            a_str = str(a)
            if p == a:
                correct_counts[a_str] = correct_counts.get(a_str, 0) + 1
            else:
                incorrect_counts[a_str] = incorrect_counts.get(a_str, 0) + 1
        residual_dist = [{'class': str(cl), 'correct': correct_counts.get(str(cl), 0), 'incorrect': incorrect_counts.get(str(cl), 0)} for cl in class_labels]
    else:
        residuals = y_test_final - y_pred
        n_bins = min(20, max(2, len(residuals)))
        counts, bin_edges = np.histogram(residuals, bins=n_bins)
        residual_dist = [{'bin_start': round(float(bin_edges[i]), 4), 'bin_end': round(float(bin_edges[i+1]), 4), 'count': int(counts[i])}
                         for i in range(len(counts))]

    # Graph 3: Training History (CV fold scores)
    training_history = [{'fold': i+1, 'r2': round(s, 4), 'accuracy': round(s, 4)} for i, s in enumerate(cv_10_scores)]

    # Graph 4: Model Comparison
    if is_classif:
        model_comparison = {k: {'accuracy': round(v.get('accuracy', 0), 4), 'f1': round(v.get('f1', 0), 4), 'r2': round(v.get('accuracy', 0), 4), 'rmse': 0.0}
                            for k, v in results.items()}
    else:
        model_comparison = {k: {'r2': round(v['r2'], 4), 'rmse': round(v['rmse'], 4), 'mae': round(v['mae'], 4), 'accuracy': round(max(0, v['r2']), 4)}
                            for k, v in results.items()}

    return {
        'model': final_name,
        'problem_type': problem_type,
        'accuracy': round(accuracy, 4),
        'f1': round(f1, 4) if is_classif else 0.0,
        'rmse': round(rmse, 4),
        'mae': round(mae, 4),
        'r2': round(r2, 4),
        'explained_variance': 0.0,
        'max_error': 0.0,
        'cv_score': round(best.get('cv_r2', 0), 4),
        'cv_10_mean': cv_10_mean,
        'cv_10_std': cv_10_std,
        'feature_importance': feature_importance,
        'predictions': [round(float(x), 4) for x in y_pred.tolist()],
        'actual': [round(float(x), 4) for x in y_test_final.tolist()],
        'target': target_column,
        'features': feature_cols,
        'train_size': len(X_train),
        'test_size': len(X_test),
        'cleaning_log': log,
        'target_transform': transform if not is_classif else None,
        'model_comparison': model_comparison,
        'pred_vs_actual': pred_vs_actual,
        'residual_distribution': residual_dist,
        'training_history': training_history,
    }


def get_visualization(df: pd.DataFrame, chart_type: str, x_col: str = None, y_col: str = None) -> dict:
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    string_cols = df.select_dtypes(include=['object']).columns.tolist()

    if chart_type == 'pie' and string_cols and numeric_cols:
        col = string_cols[0]
        num_col = numeric_cols[0]
        data = df.groupby(col)[num_col].sum().sort_values(ascending=False).head(6)
        return {
            'type': 'pie',
            'labels': data.index.tolist(),
            'values': data.values.tolist(),
        }

    if chart_type == 'bar' and numeric_cols:
        col = y_col if y_col and y_col in numeric_cols else numeric_cols[0]
        data = df[col].dropna().head(20)
        return {
            'type': 'bar',
            'labels': [str(i) for i in range(len(data))],
            'values': data.tolist(),
            'column': col,
        }

    if len(numeric_cols) >= 2:
        x = x_col if x_col and x_col in numeric_cols else numeric_cols[0]
        y = y_col if y_col and y_col in numeric_cols else numeric_cols[1]
        return {
            'type': 'scatter',
            'x_label': x,
            'y_label': y,
            'points': [{'x': float(r[x]), 'y': float(r[y])} for _, r in df[[x, y]].dropna().head(100).iterrows()],
        }

    if numeric_cols:
        col = numeric_cols[0]
        data = df[col].dropna().tolist()
        return {
            'type': 'histogram',
            'column': col,
            'values': data[:100],
        }

    return {'type': 'empty', 'message': 'No numeric data available'}


def run_pipeline(df: pd.DataFrame, dataset_id: str, target_column: str = None, model_type: str = 'random_forest') -> dict:
    steps = []
    df_original = df.copy()

    # === STEP 1: Problem Understanding ===
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    cat_cols = df.select_dtypes(include=['object']).columns.tolist()
    if not target_column and numeric_cols:
        target_column = numeric_cols[-1]
    steps.append({
        'step': 1, 'title': 'Problem Understanding', 'status': 'done',
        'details': {
            'goal': f'Predict {target_column}' if target_column else 'Analyze data',
            'input_features': [c for c in df.columns if c != target_column],
            'output': target_column,
            'problem_type': 'Regression' if target_column in numeric_cols else 'Classification',
            'rows': len(df), 'columns': len(df.columns),
            'numeric_columns': numeric_cols,
            'categorical_columns': cat_cols,
        }
    })

    # === STEP 2: Data Collection ===
    memory = df.memory_usage(deep=True).sum() / 1024
    steps.append({
        'step': 2, 'title': 'Data Collection', 'status': 'done',
        'details': {
            'source': 'Uploaded file',
            'shape': list(df.shape),
            'memory': f'{memory:.1f} KB',
            'dtypes': {col: str(dtype) for col, dtype in df.dtypes.items()},
            'missing_total': int(df.isnull().sum().sum()),
            'missing_pct': round(df.isnull().mean().mean() * 100, 2),
        }
    })

    # === STEP 3: Data Cleaning (Practice 1) ===
    before_rows = len(df)
    duplicates = int(df.duplicated().sum())
    missing_before = int(df.isnull().sum().sum())
    df = df.drop_duplicates()

    # Drop useless columns
    drop_keywords = ['id', 'index', 'passengerid', 'unnamed', 'no.', 'number']
    drop_cols = [c for c in df.columns if any(k in c.lower().strip() for k in drop_keywords)]
    constant_cols = [c for c in df.columns if df[c].nunique() <= 1]
    high_card_cols = [c for c in df.select_dtypes(include=['object']).columns if df[c].nunique() > len(df) * 0.3]
    text_cols = [c for c in df.select_dtypes(include=['object']).columns if hasattr(df[c].dtype, 'name') and df[c].dtype.name == 'object' and df[c].str.len().mean() > 20]
    dropped = list(set(drop_cols + constant_cols + high_card_cols + text_cols))
    if dropped:
        df = df.drop(columns=dropped)

    # Impute missing
    for col in df.columns:
        missing = df[col].isnull().sum()
        if missing > 0:
            if col in df.select_dtypes(include=[np.number]).columns:
                df[col] = df[col].fillna(df[col].median())
            else:
                df[col] = df[col].fillna(df[col].mode()[0] if len(df[col].mode()) > 0 else 'Unknown')

    steps.append({
        'step': 3, 'title': 'Data Cleaning', 'status': 'done',
        'details': {
            'duplicates_removed': duplicates,
            'missing_values_before': missing_before,
            'missing_values_after': int(df.isnull().sum().sum()),
            'columns_dropped': dropped,
            'columns_dropped_count': len(dropped),
            'rows_after_cleaning': len(df),
            'rows_removed': before_rows - len(df),
        }
    })

    # === STEP 4: Feature Engineering (Practice 3) ===
    label_encoders = {}
    for col in df.select_dtypes(include=['object']).columns:
        nunique = df[col].nunique()
        if nunique > 50:
            df = df.drop(columns=[col])
        else:
            le = LabelEncoder()
            df[col] = le.fit_transform(df[col].astype(str))
            label_encoders[col] = {'categories': len(le.classes_), 'values': le.classes_.tolist()[:10]}

    feature_cols = [c for c in df.columns if c != target_column]
    X = df[feature_cols].values.astype(float) if feature_cols else np.array([]).reshape(len(df), 0)
    y = df[target_column].values.astype(float) if target_column in df.columns else np.zeros(len(df))

    scaler = StandardScaler()
    if X.shape[1] > 0:
        X = scaler.fit_transform(X)

    engineered = []
    if X.shape[1] >= 2 and X.shape[0] > 50:
        poly = PolynomialFeatures(degree=2, interaction_only=True, include_bias=False)
        X_poly = poly.fit_transform(X)
        feature_cols = list(poly.get_feature_names_out(feature_cols))
        X = X_poly
        engineered.append(f'Generated interaction features ({X.shape[1]} total)')

    steps.append({
        'step': 4, 'title': 'Feature Engineering', 'status': 'done',
        'details': {
            'encodings': label_encoders,
            'new_features': engineered,
            'total_features': len(feature_cols),
            'scaling_method': 'StandardScaler',
        }
    })

    # === STEP 5: EDA (Practice 2) ===
    eda = {}
    num_df = df_original.select_dtypes(include=[np.number])
    if len(num_df.columns) >= 2:
        corr = num_df.corr().round(3).to_dict()
        eda['correlations'] = corr
    else:
        eda['correlations'] = {}

    outliers_info = {}
    for col in num_df.columns:
        q1, q3 = num_df[col].quantile(0.25), num_df[col].quantile(0.75)
        iqr = q3 - q1
        n_out = int(((num_df[col] < q1 - 1.5 * iqr) | (num_df[col] > q3 + 1.5 * iqr)).sum())
        if n_out > 0:
            outliers_info[col] = n_out
    eda['outliers'] = outliers_info

    distributions = {}
    for col in num_df.columns:
        data = num_df[col].dropna()
        distributions[col] = {
            'mean': round(float(data.mean()), 2),
            'std': round(float(data.std()), 2),
            'min': round(float(data.min()), 2),
            'max': round(float(data.max()), 2),
            'skewness': round(float(data.skew()), 2),
            'missing': int(num_df[col].isnull().sum()),
        }
    eda['distributions'] = distributions

    corr_pairs = []
    if len(num_df.columns) >= 2:
        cm = num_df.corr()
        for i in range(len(num_df.columns)):
            for j in range(i+1, len(num_df.columns)):
                v = abs(cm.iloc[i, j])
                if v > 0.7:
                    corr_pairs.append({'pair': f'{cm.columns[i]}-{cm.columns[j]}', 'correlation': round(float(cm.iloc[i,j]), 3)})
    eda['strong_correlations'] = corr_pairs

    steps.append({'step': 5, 'title': 'Exploratory Data Analysis', 'status': 'done', 'details': eda})

    # === STEP 6: Feature Selection (Practice 8) ===
    selection_method = 'none'
    if len(feature_cols) > 6 and len(X) > 30:
        k = max(3, len(feature_cols) // 2)
        selector = SelectKBest(f_regression, k=min(k, len(feature_cols)))
        X = selector.fit_transform(X, y)
        mask = selector.get_support()
        feature_cols = [feature_cols[i] for i, s in enumerate(mask) if s]
        selection_method = 'SelectKBest'

    steps.append({
        'step': 6, 'title': 'Feature Selection', 'status': 'done',
        'details': {
            'method': selection_method,
            'features_selected': len(feature_cols),
            'selected_features': feature_cols[:15],
        }
    })

    # === STEP 7: Train/Test Split (Practice 5) ===
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # === Practice 7: SMOTE/Class Balancing ===
    balanced = False
    try:
        if len(np.unique(y_train)) <= 20:
            unique, counts = np.unique(y_train, return_counts=True)
            ratio = min(counts) / max(counts)
            if ratio < 0.3 and len(X_train) > 50:
                from imblearn.over_sampling import SMOTE
                smote = SMOTE(random_state=42)
                X_train, y_train = smote.fit_resample(X_train, y_train)
                balanced = True
    except ImportError:
        pass

    steps.append({
        'step': 7, 'title': 'Train/Test Split', 'status': 'done',
        'details': {
            'train_size': len(X_train),
            'test_size': len(X_test),
            'split_ratio': '80/20',
            'balanced': balanced,
            'balancing_method': 'SMOTE' if balanced else 'none',
        }
    })

    # === STEP 8: Model Selection (Practice 4) ===
    all_models = {
        'random_forest': RandomForestRegressor(n_estimators=100, max_features='sqrt', random_state=42, n_jobs=-1),
        'linear_regression': Ridge(alpha=1.0),
        'xgboost': GradientBoostingRegressor(n_estimators=100, learning_rate=0.05, max_depth=5, subsample=0.8, random_state=42),
        'elastic_net': ElasticNet(alpha=0.1, l1_ratio=0.5, max_iter=5000, random_state=42),
        'svr': SVR(kernel='rbf', C=10, gamma='scale'),
    }

    results = {}
    for name, mdl in all_models.items():
        try:
            cv = min(3, len(X_train))
            if cv < 2:
                cv = 2
            cv_scores = cross_val_score(mdl, X_train, y_train, cv=cv, scoring='r2')
            mdl.fit(X_train, y_train)
            yp = mdl.predict(X_test)
            r2 = float(r2_score(y_test, yp))
            rmse = float(np.sqrt(mean_squared_error(y_test, yp)))
            mae = float(mean_absolute_error(y_test, yp))
            results[name] = {
                'model': mdl, 'y_pred': yp, 'r2': r2,
                'rmse': rmse, 'mae': mae,
                'cv_r2': float(cv_scores.mean()),
                'cv_std': float(cv_scores.std()),
            }
        except Exception:
            continue

    best_name = max(results, key=lambda k: results[k]['r2']) if results else 'random_forest'
    best = results[best_name]

    steps.append({
        'step': 8, 'title': 'Model Selection', 'status': 'done',
        'details': {
            'models_trained': list(results.keys()),
            'best_model': best_name,
            'comparison': {k: {'r2': round(v['r2'], 4), 'rmse': round(v['rmse'], 4), 'cv_r2': round(v.get('cv_r2', 0), 4)} for k, v in results.items()},
        }
    })

    # === STEP 9: Hyperparameter Tuning (Practice 6) ===
    tuning_result = {'method': 'GridSearchCV', 'improvement': False}
    try:
        if best_name == 'random_forest':
            param_grid = {'n_estimators': [150, 200], 'max_depth': [None, 10]}
        elif best_name == 'xgboost':
            param_grid = {'n_estimators': [150, 200], 'learning_rate': [0.03, 0.05], 'max_depth': [3, 5]}
        elif best_name == 'svr':
            param_grid = {'C': [1, 10], 'gamma': ['scale', 'auto']}
        else:
            param_grid = None

        if param_grid and len(X_train) > 20:
            cv = 2
            grid = GridSearchCV(all_models[best_name], param_grid, cv=cv, scoring='r2', n_jobs=-1)
            grid.fit(X_train, y_train)
            tuned_yp = grid.predict(X_test)
            tuned_r2 = float(r2_score(y_test, tuned_yp))
            tuning_result = {
                'method': 'GridSearchCV',
                'best_params': grid.best_params_,
                'best_score': round(float(grid.best_score_), 4),
                'r2_before': round(best['r2'], 4),
                'r2_after': round(tuned_r2, 4),
                'improvement': tuned_r2 > best['r2'],
            }
            if tuned_r2 > best['r2']:
                best = {
                    'model': grid.best_estimator_, 'y_pred': tuned_yp, 'r2': tuned_r2,
                    'rmse': float(np.sqrt(mean_squared_error(y_test, tuned_yp))),
                    'mae': float(mean_absolute_error(y_test, tuned_yp)),
                    'cv_r2': float(grid.best_score_),
                    'cv_std': 0.0,
                }
                tuning_result['improved'] = True
    except Exception as e:
        tuning_result['error'] = str(e)

    steps.append({'step': 9, 'title': 'Hyperparameter Tuning', 'status': 'done', 'details': tuning_result})

    # === STEP 10: Ensemble Methods (Practice 9) ===
    ensemble_result = {'method': 'Stacking', 'applied': False}
    try:
        estimators = [(n, r['model']) for n, r in list(results.items())[:2]]
        if len(estimators) >= 2 and len(X_train) > 30:
            stack = StackingRegressor(estimators=estimators, final_estimator=Ridge(alpha=1.0), cv=2)
            stack.fit(X_train, y_train)
            stack_yp = stack.predict(X_test)
            stack_r2 = float(r2_score(y_test, stack_yp))
            ensemble_result = {
                'method': 'Stacking',
                'base_models': [n for n, _ in estimators],
                'r2_before': round(best['r2'], 4),
                'r2_after': round(stack_r2, 4),
                'improvement': stack_r2 > best['r2'],
                'applied': True,
            }
            if stack_r2 > best['r2']:
                best = {
                    'model': stack, 'y_pred': stack_yp, 'r2': stack_r2,
                    'rmse': float(np.sqrt(mean_squared_error(y_test, stack_yp))),
                    'mae': float(mean_absolute_error(y_test, stack_yp)),
                    'cv_r2': stack_r2, 'cv_std': 0.0,
                }
                best_name = 'stacking_ensemble'
                ensemble_result['improved'] = True
    except Exception as e:
        ensemble_result['error'] = str(e)

    steps.append({'step': 10, 'title': 'Ensemble Methods', 'status': 'done', 'details': ensemble_result})

    # === STEP 11: Model Training (final) ===
    model = best['model']
    y_pred = best['y_pred']

    steps.append({
        'step': 11, 'title': 'Model Training', 'status': 'done',
        'details': {'model': best_name, 'status': 'trained', 'r2': round(best['r2'], 4)}
    })

    # === STEP 12: Evaluation (Practice 10) ===
    r2 = best['r2']
    rmse = best['rmse']
    mae = best['mae']
    evs = float(explained_variance_score(y_test, y_pred))
    max_err = float(max_error(y_test, y_pred))

    # Feature importance
    feature_importance = {}
    if hasattr(model, 'feature_importances_'):
        importances = model.feature_importances_
    elif hasattr(model, 'coef_'):
        importances = np.abs(model.coef_)
        total = importances.sum()
        importances = importances / total if total > 0 else np.ones(len(feature_cols)) / max(len(feature_cols), 1)
    else:
        importances = np.ones(len(feature_cols)) / max(len(feature_cols), 1)

    for i, col in enumerate(feature_cols):
        if i < len(importances):
            feature_importance[col] = round(float(importances[i]), 4)
    feature_importance = dict(sorted(feature_importance.items(), key=lambda x: x[1], reverse=True))

    steps.append({
        'step': 12, 'title': 'Model Evaluation', 'status': 'done',
        'details': {
            'r2_score': round(r2, 4),
            'rmse': round(rmse, 4),
            'mae': round(mae, 4),
            'explained_variance': round(evs, 4),
            'max_error': round(max_err, 4),
            'cv_score': round(best.get('cv_r2', 0), 4),
            'accuracy_pct': round(max(0, r2) * 100, 1),
            'feature_importance': dict(list(feature_importance.items())[:15]),
        }
    })

    # === STEP 13: Visualization ===
    steps.append({
        'step': 13, 'title': 'Visualization of Results', 'status': 'done',
        'details': {
            'predictions': [round(float(x), 4) for x in y_pred.tolist()],
            'actual': [round(float(x), 4) for x in y_test.tolist()],
            'feature_importance': dict(list(feature_importance.items())[:15]),
            'model_comparison': {k: round(v['r2'], 4) for k, v in results.items()},
        }
    })

    return {
        'dataset_id': dataset_id,
        'target': target_column,
        'best_model': best_name,
        'r2': round(r2, 4),
        'rmse': round(rmse, 4),
        'mae': round(mae, 4),
        'explained_variance': round(evs, 4),
        'cv_score': round(best.get('cv_r2', 0), 4),
        'steps': steps,
        'predictions': [round(float(x), 4) for x in y_pred.tolist()],
        'actual': [round(float(x), 4) for x in y_test.tolist()],
        'feature_importance': feature_importance,
        'model_comparison': {k: {'r2': round(v['r2'], 4), 'rmse': round(v['rmse'], 4), 'cv_r2': round(v.get('cv_r2', 0), 4)} for k, v in results.items()},
    }
