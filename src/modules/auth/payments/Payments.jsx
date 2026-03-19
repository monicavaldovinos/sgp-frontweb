import { useEffect, useMemo, useState } from "react";
import PaymentRow from "./components/PaymentRow";
import ViewPaymentModal from "./components/ViewPayment";
import DeletePaymentModal from "./components/DeletePayment";
import ConfirmPaymentModal from "./components/ConfirmPayment";
import {
  getPayments,
  deletePayment,
  realizarPayment,
} from "../../../api/paymentService";

export default function Payments() {
  const [query, setQuery] = useState("");
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("es-MX", {
      style: "currency",
      currency: "MXN",
    });

  const openModal = (modalId) => {
    const modalElement = document.getElementById(modalId);
    if (!modalElement || !window.bootstrap) return;

    const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement);
    modal.show();
  };

  const closeModal = (modalId) => {
    const modalElement = document.getElementById(modalId);
    if (!modalElement || !window.bootstrap) return;

    const modal = window.bootstrap.Modal.getInstance(modalElement);
    modal?.hide();
  };

  const handleGetPayments = async () => {
    try {
      setLoading(true);

      const response = await getPayments();
      const list = Array.isArray(response?.data) ? response.data : [];

      setPayments(list);
    } catch (error) {
      console.error("Error cargando pagos:", error);
      setPayments([]);
      alert("No se pudieron cargar los pagos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGetPayments();
  }, []);

  const handleViewPayment = (payment) => {
    setSelectedPayment(payment);
    openModal("viewPaymentModal");
  };

  const handleAskDeletePayment = (payment) => {
    setSelectedPayment(payment);
    openModal("deletePaymentModal");
  };

  const handleAskConfirmPayment = (payment) => {
    setSelectedPayment(payment);
    openModal("confirmPaymentModal");
  };

  const handleDeletePayment = async (id) => {
    try {
      setProcessing(true);
      await deletePayment(id);
      closeModal("deletePaymentModal");
      setSelectedPayment(null);
      await handleGetPayments();
      alert("Pago eliminado correctamente.");
    } catch (error) {
      console.error("Error eliminando pago:", error);
      alert(
        error?.response?.data?.message || "No se pudo eliminar el pago."
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmPayment = async ({ id, horas, tarifa, descripcion }) => {
    try {
      setProcessing(true);

      await realizarPayment(id, {
        horas,
        tarifa,
        descripcion,
      });

      closeModal("confirmPaymentModal");
      setSelectedPayment(null);
      await handleGetPayments();
      alert("Pago realizado correctamente.");
    } catch (error) {
      console.error("Error realizando pago:", error);
      alert(
        error?.response?.data?.message || "No se pudo realizar el pago."
      );
    } finally {
      setProcessing(false);
    }
  };

  const filteredPayments = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return payments;

    return payments.filter((payment) => {
      const persona = payment.usuario?.nombre?.toLowerCase() || "";
      const proyecto = payment.proyecto?.nombre?.toLowerCase() || "";
      const periodo = payment.periodo?.toLowerCase() || "";
      const estatus = payment.estatus?.toLowerCase() || "";
      const concepto = payment.concepto?.toLowerCase() || "";

      return (
        persona.includes(q) ||
        proyecto.includes(q) ||
        periodo.includes(q) ||
        estatus.includes(q) ||
        concepto.includes(q)
      );
    });
  }, [payments, query]);

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
        <h2 className="m-0">
          <i className="bi bi-cash-stack me-2"></i>
          Pagos
        </h2>
      </div>

      <section className="mb-4">
        <div className="input-group" style={{ maxWidth: "500px" }}>
          <span className="input-group-text">
            <i className="bi bi-search"></i>
          </span>
          <input
            type="search"
            className="form-control"
            placeholder="Buscar por persona, proyecto, periodo, concepto o estatus"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </section>

      <section>
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="teams-table-head">
              <tr>
                <th>Persona</th>
                <th>Proyecto</th>
                <th>Periodo</th>
                <th>Horas</th>
                <th>Tarifa</th>
                <th>Total</th>
                <th>Estatus</th>
                <th>Fecha de pago</th>
                <th className="text-center">Acciones</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="text-center py-4">
                    Cargando pagos...
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-4">
                    No hay pagos registrados.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((payment) => (
                  <PaymentRow
                    key={payment.idPago}
                    payment={payment}
                    onView={handleViewPayment}
                    onDelete={handleAskDeletePayment}
                    onConfirmPay={handleAskConfirmPayment}
                    formatMoney={formatMoney}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ViewPaymentModal payment={selectedPayment} formatMoney={formatMoney} />

      <DeletePaymentModal
        payment={selectedPayment}
        onDeletePayment={handleDeletePayment}
        processing={processing}
      />

      <ConfirmPaymentModal
        payment={selectedPayment}
        onConfirmPayment={handleConfirmPayment}
        formatMoney={formatMoney}
        processing={processing}
      />
    </div>
  );
}