import api from "./axios";

export const getPayments = async () => {
  const response = await api.get("/pagos");
  return response.data;
};

export const getPaymentById = async (id) => {
  const response = await api.get(`/pagos/${id}`);
  return response.data;
};

export const getPaymentsByProyecto = async (idProyecto) => {
  const response = await api.get(`/pagos/proyecto/${idProyecto}`);
  return response.data;
};

export const getPaymentsByUsuario = async (idUsuario) => {
  const response = await api.get(`/pagos/usuario/${idUsuario}`);
  return response.data;
};

export const createPayment = async (payment) => {
  const response = await api.post("/pagos", payment);
  return response.data;
};

export const updatePayment = async (id, payment) => {
  const response = await api.put(`/pagos/${id}`, payment);
  return response.data;
};

export const realizarPayment = async (id, data) => {
  const response = await api.patch(`/pagos/${id}/realizar`, data);
  return response.data;
};

export const cambiarEstatusPayment = async (id, estatus) => {
  const response = await api.patch(`/pagos/${id}/estatus?estatus=${estatus}`);
  return response.data;
};

export const deletePayment = async (id) => {
  const response = await api.delete(`/pagos/${id}`);
  return response.data;
};