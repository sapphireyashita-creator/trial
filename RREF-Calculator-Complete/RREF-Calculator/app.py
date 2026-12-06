from flask import Flask, jsonify, render_template, request
from sympy import Matrix, Rational, SympifyError

app = Flask(__name__)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/rref", methods=["POST"])
def calculate_rref():
    """Calculate RREF while recording every elementary row operation."""
    try:
        data = request.get_json(silent=True) or {}
        values = data.get("matrix")

        if not isinstance(values, list) or not values:
            return jsonify({"error": "Please enter a matrix."}), 400

        row_count = len(values)
        if not 1 <= row_count <= 6:
            return jsonify({"error": "The matrix must have between 1 and 6 rows."}), 400

        if any(not isinstance(row, list) for row in values):
            return jsonify({"error": "The matrix data is invalid."}), 400

        col_count = len(values[0])
        if not 1 <= col_count <= 6:
            return jsonify({"error": "The matrix must have between 1 and 6 columns."}), 400

        if any(len(row) != col_count for row in values):
            return jsonify({"error": "Every row must have the same number of columns."}), 400

        # Rational handles integers, decimals, and fractions such as "1/2" exactly.
        matrix = Matrix([
            [Rational(str(value).strip()) for value in row]
            for row in values
        ])

        initial = [[str(value) for value in row] for row in matrix.tolist()]
        steps = []

        def current_matrix():
            return [[str(value) for value in row] for row in matrix.tolist()]

        def save_step(operation, explanation, pivot_row, pivot_col):
            steps.append({
                "operation": operation,
                "description": explanation,
                "matrix": current_matrix(),
                "pivot": [pivot_row, pivot_col]
            })

        pivot_row = 0

        # Gauss-Jordan elimination: each row operation is saved for the UI.
        for col in range(col_count):
            if pivot_row >= row_count:
                break

            selected_row = None
            for row in range(pivot_row, row_count):
                if matrix[row, col] != 0:
                    selected_row = row
                    break

            if selected_row is None:
                continue

            if selected_row != pivot_row:
                matrix.row_swap(pivot_row, selected_row)
                save_step(
                    f"R{pivot_row + 1} ↔ R{selected_row + 1}",
                    f"Swap Row {pivot_row + 1} and Row {selected_row + 1} so a nonzero number moves into the pivot position.",
                    pivot_row, col
                )

            pivot_value = matrix[pivot_row, col]

            if pivot_value != 1:
                matrix.row_op(pivot_row, lambda value, j: value / pivot_value)
                save_step(
                    f"R{pivot_row + 1} → (1/{pivot_value})R{pivot_row + 1}",
                    f"Divide every entry in Row {pivot_row + 1} by {pivot_value}. This makes the pivot equal to 1.",
                    pivot_row, col
                )

            for row in range(row_count):
                if row == pivot_row:
                    continue

                factor = matrix[row, col]
                if factor != 0:
                    matrix.row_op(
                        row,
                        lambda value, j, factor=factor: value - factor * matrix[pivot_row, j]
                    )
                    save_step(
                        f"R{row + 1} → R{row + 1} - ({factor})R{pivot_row + 1}",
                        f"Use Row {pivot_row + 1} to eliminate {factor} in Row {row + 1}, Column {col + 1}.",
                        pivot_row, col
                    )

            pivot_row += 1

        final_matrix = current_matrix()

        return jsonify({
            "initial": initial,
            "steps": steps,
            "rref": final_matrix
        })

    except (ValueError, TypeError, SympifyError, ZeroDivisionError):
        return jsonify({
            "error": "Please enter valid numbers. You can use whole numbers, decimals, or fractions like 1/2."
        }), 400
    except Exception:
        app.logger.exception("Unexpected error while calculating RREF")
        return jsonify({"error": "Something went wrong while calculating the matrix."}), 500


if __name__ == "__main__":
    app.run(debug=True)
