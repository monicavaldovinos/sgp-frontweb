export default function DeletePaymentModal({ payment, onDeletePayment }) {
  if (!payment) return null;

  const handleDelete = () => {
    onDeletePayment(payment.id);

    const btnClose = document.getElementById("btnCloseDeletePaymentModal");
    btnClose?.click();
  };

  return (
    <div
      className="modal fade project-modal"
      id="deletePaymentModal"
      tabIndex="-1"
      aria-hidden="true"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 rounded-4">
          <div className="modal-body p-4 p-md-5 text-center">
            <i
              className="bi bi-trash-fill"
              style={{ fontSize: "3rem", color: "#dc3545" }}
            ></i>

            <h2 className="modal-title-custom mt-3">Eliminar pago</h2>

            <p className="text-muted mb-1">
              ¿Estás segura de eliminar este pago?
            </p>

            <p className="fw-semibold mb-1">{payment.usuario?.nombre ?? "—"}</p>
            <p className="text-muted">{payment.proyecto?.nombre ?? "—"}</p>

            <div className="d-flex justify-content-center gap-2 mt-4">
              <button
                id="btnCloseDeletePaymentModal"
                type="button"
                className="btn btn-secondary px-4"
                data-bs-dismiss="modal"
              >
                Cancelar
              </button>

              <button
                type="button"
                className="btn btn-danger px-4"
                onClick={handleDelete}
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}