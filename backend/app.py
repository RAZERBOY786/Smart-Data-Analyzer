from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import uuid
import os
from io import StringIO, BytesIO
from ml_engine import (
    save_dataset, load_dataset, list_datasets,
    generate_insights, run_prediction, get_visualization, run_pipeline,
    diagnose_dataset, clean_dataset
)

app = Flask(__name__)
CORS(app, origins=['*'])
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'version': '1.0.0'})


@app.route('/api/upload', methods=['POST'])
def upload():
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'Empty filename'}), 400

    try:
        filename = file.filename.lower()

        if filename.endswith('.csv') or filename.endswith('.tsv'):
            content = file.read().decode('utf-8')
            sep = '\t' if filename.endswith('.tsv') else ','
            df = pd.read_csv(StringIO(content), sep=sep)
        elif filename.endswith('.json'):
            content = file.read().decode('utf-8')
            df = pd.read_json(StringIO(content))
        elif filename.endswith('.xlsx') or filename.endswith('.xls'):
            df = pd.read_excel(BytesIO(file.read()))
        else:
            return jsonify({'error': 'Unsupported file type. Use CSV, JSON, TSV, or XLSX.'}), 400

        if df.empty:
            return jsonify({'error': 'Dataset is empty'}), 400

        dataset_id = str(uuid.uuid4())[:8]
        result = save_dataset(df, dataset_id, file.filename)
        return jsonify(result), 201

    except pd.errors.ParserError as e:
        return jsonify({'error': f'Failed to parse file: {str(e)}'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/datasets', methods=['GET'])
def get_datasets():
    try:
        datasets = list_datasets()
        return jsonify(datasets)
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/datasets/<dataset_id>', methods=['DELETE'])
def delete_dataset(dataset_id):
    try:
        path = os.path.join(os.path.dirname(__file__), 'data', f'{dataset_id}.csv')
        if os.path.exists(path):
            os.remove(path)
            return jsonify({'message': 'Deleted'})
        return jsonify({'error': 'Not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/insights/<dataset_id>', methods=['GET'])
def get_insights(dataset_id):
    try:
        df = load_dataset(dataset_id)
        insights = generate_insights(df)
        return jsonify(insights)
    except FileNotFoundError:
        return jsonify({'error': 'Dataset not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        dataset_id = data.get('dataset_id')
        model_type = data.get('model', 'random_forest')
        target_column = data.get('target_column')

        if not dataset_id or not target_column:
            return jsonify({'error': 'dataset_id and target_column are required'}), 400

        df = load_dataset(dataset_id)
        result = run_prediction(df, model_type, target_column)
        return jsonify(result)
    except FileNotFoundError:
        return jsonify({'error': 'Dataset not found'}), 404
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/visualize/<dataset_id>', methods=['GET'])
def visualize(dataset_id):
    try:
        chart_type = request.args.get('chart_type', 'bar')
        x_col = request.args.get('x_axis')
        y_col = request.args.get('y_axis')

        df = load_dataset(dataset_id)
        result = get_visualization(df, chart_type, x_col, y_col)
        return jsonify(result)
    except FileNotFoundError:
        return jsonify({'error': 'Dataset not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/stats', methods=['GET'])
def stats():
    try:
        datasets = list_datasets()
        total_rows = sum(d['rows'] for d in datasets)
        total_cols = sum(d['columns'] for d in datasets)

        models_dir = os.path.join(os.path.dirname(__file__), 'models')
        models_count = len([f for f in os.listdir(models_dir)]) if os.path.exists(models_dir) else 0

        return jsonify({
            'total_datasets': len(datasets),
            'total_rows': total_rows,
            'total_columns': total_cols,
            'models_trained': models_count,
            'last_upload': datasets[-1]['name'] if datasets else 'Never',
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/pipeline/<dataset_id>', methods=['POST'])
def pipeline(dataset_id):
    try:
        df = load_dataset(dataset_id)
        data = request.get_json() or {}
        target_column = data.get('target_column')
        model_type = data.get('model', 'random_forest')
        result = run_pipeline(df, dataset_id, target_column, model_type)
        return jsonify(result)
    except FileNotFoundError:
        return jsonify({'error': 'Dataset not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/datasets/<dataset_id>/diagnose', methods=['GET'])
def diagnose(dataset_id):
    try:
        df = load_dataset(dataset_id)
        result = diagnose_dataset(df)
        return jsonify(result)
    except FileNotFoundError:
        return jsonify({'error': 'Dataset not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/datasets/<dataset_id>/clean', methods=['POST'])
def clean(dataset_id):
    try:
        df = load_dataset(dataset_id)
        result = clean_dataset(df, dataset_id)
        return jsonify(result)
    except FileNotFoundError:
        return jsonify({'error': 'Dataset not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    os.makedirs(os.path.join(os.path.dirname(__file__), 'data'), exist_ok=True)
    os.makedirs(os.path.join(os.path.dirname(__file__), 'models'), exist_ok=True)
    print('Smart Data Analyzer API starting on http://localhost:5000')
    app.run(host='0.0.0.0', port=5000, debug=True)