import { useEffect, useMemo, useState } from "react";
import "./leader.css";
import { getMyProjects } from "../../../api/projectService";
import { getAvailableUsersForTeam } from "../../../api/userService";
import { createTask, deleteTask, getTasksByProject, updateTask } from "../../../api/taskService";

function badgeClass(text) {
  return String(text || "").toLowerCase().replace(/\s+/g, "-");
}

function Modal({ show, title, children, onClose, maxWidth = 760 }) {
  if (!show) return null;
  return (
    <div className="custom-modal-backdrop" style={{ zIndex: 1050 }}>
      <div className="custom-materials-modal project-modal" style={{ maxWidth: `${maxWidth}px`, position: "relative" }}>
        <button type="button" className="btn-close" onClick={onClose} style={{ position:"absolute", top:20, right:20 }}></button>
        <h2 className="modal-title-custom mb-4">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export default function LeaderTasks() {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [query, setQuery] = useState("");
  const [estado, setEstado] = useState("Todos");
  const [miembro, setMiembro] = useState("Todos");
  const [mode, setMode] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [projectsRes, usersRes] = await Promise.all([getMyProjects(), getAvailableUsersForTeam()]);
      const myProjects = Array.isArray(projectsRes?.data) ? projectsRes.data : Array.isArray(projectsRes) ? projectsRes : [];
      const availableUsers = Array.isArray(usersRes?.data) ? usersRes.data : Array.isArray(usersRes) ? usersRes : [];
      setProjects(myProjects);
      setUsers(availableUsers);

      const allTasksNested = await Promise.all(myProjects.map((p) => getTasksByProject(p.idProyecto || p.id)));
      const merged = allTasksNested.flatMap((r) => Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : []);
      setTasks(merged);
    } catch (e) {
      console.error(e);
      setProjects([]); setUsers([]); setTasks([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  const mappedUsers = useMemo(() => users.map((u) => ({
    id: u.idUsuario || u.id,
    nombre: [u.nombre, u.apellidoPaterno, u.apellidoMaterno].filter(Boolean).join(" ") || u.nombre || "Sin nombre",
  })), [users]);

  const mappedTasks = useMemo(() => tasks.map((t) => ({
    id: t.idTarea || t.id,
    nombre: t.nombre,
    descripcion: t.descripcion || "",
    prioridad: t.prioridad || "MEDIA",
    estado: t.estado || "PENDIENTE",
    fechaInicio: t.fechaInicio || "",
    fechaFin: t.fechaFin || "",
    usuarioId: t.usuarioAsignado?.idUsuario || t.usuarioAsignado?.id || "",
    usuario: [t.usuarioAsignado?.nombre, t.usuarioAsignado?.apellidoPaterno, t.usuarioAsignado?.apellidoMaterno].filter(Boolean).join(" ") || t.usuarioAsignado?.nombre || "Sin asignar",
    proyectoId: t.proyecto?.idProyecto || t.proyecto?.id || "",
    proyecto: t.proyecto?.nombre || t.proyecto?.nombreProyecto || "Sin proyecto",
    raw: t,
  })), [tasks]);

  const filtered = useMemo(() => mappedTasks.filter((t) => {
    const q = query.toLowerCase();
    const okQuery = !q || t.nombre.toLowerCase().includes(q) || t.descripcion.toLowerCase().includes(q);
    const okEstado = estado === "Todos" || t.estado === estado;
    const okMiembro = miembro === "Todos" || String(t.usuarioId) === miembro;
    return okQuery && okEstado && okMiembro;
  }), [mappedTasks, query, estado, miembro]);

  const open = (mode, task = null) => { setMode(mode); setSelectedTask(task); };
  const close = () => { setMode(""); setSelectedTask(null); };

  const handleSave = async (form) => {
    try {
      setSubmitting(true);
      const payload = {
        nombre: form.nombre,
        descripcion: form.descripcion,
        fechaFin: form.fechaFin || null,
        prioridad: form.prioridad,
        estado: form.estado,
        proyecto: { idProyecto: Number(form.proyectoId) },
        usuarioAsignado: form.usuarioId ? { idUsuario: Number(form.usuarioId) } : null,
      };
      if (mode === "create") await createTask(payload);
      else await updateTask(selectedTask.id, payload);
      close();
      await loadData();
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "No se pudo guardar la tarea.");
    } finally { setSubmitting(false); }
  };

  const handleDelete = async () => {
    try {
      setSubmitting(true);
      await deleteTask(selectedTask.id);
      close();
      await loadData();
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "No se pudo eliminar la tarea.");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="leader-page">
      <div className="leader-section">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">
          <div className="leader-title m-0"><i className="bi bi-clipboard-check"></i> Asignación de Tareas</div>
          <button className="leader-btn-primary" onClick={() => open("create")}>+ Nueva tarea</button>
        </div>

        <div className="leader-filter-bar row g-3">
          <div className="col-md-5">
            <label className="small fw-semibold mb-1">Buscar tarea</label>
            <input className="form-control" placeholder="Nombre o descripción..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="col-md-3">
            <label className="small fw-semibold mb-1">Estado</label>
            <select className="form-select" value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option>Todos</option>
              <option>PENDIENTE</option>
              <option>EN PROGRESO</option>
              <option>TERMINADO</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="small fw-semibold mb-1">Miembro</label>
            <select className="form-select" value={miembro} onChange={(e) => setMiembro(e.target.value)}>
              <option value="Todos">Todos</option>
              {mappedUsers.map((u) => <option key={u.id} value={String(u.id)}>{u.nombre}</option>)}
            </select>
          </div>
        </div>

        {loading ? <div className="leader-empty">Cargando tareas...</div> : (
          <div className="leader-grid">
            {filtered.map((task) => (
              <div key={task.id} className="leader-task-card">
                <div className="d-flex justify-content-between gap-2">
                  <h5>{task.nombre}</h5>
                  <div className="d-flex gap-2">
                    <button className="btn btn-sm btn-primary" onClick={() => open("edit", task)}><i className="bi bi-pencil-fill"></i></button>
                    <button className="btn btn-sm btn-danger" onClick={() => open("delete", task)}><i className="bi bi-trash-fill"></i></button>
                  </div>
                </div>
                <div className="leader-task-desc">{task.descripcion}</div>
                <div className="d-flex gap-2 flex-wrap mt-2">
                  <span className={`leader-badge ${badgeClass(task.prioridad)}`}>{task.prioridad}</span>
                  <span className={`leader-badge ${badgeClass(task.estado)}`}>{task.estado}</span>
                </div>
                <div className="leader-meta-row"><span>Inicio: {task.fechaInicio || '—'}</span><span>Fin: {task.fechaFin || '—'}</span></div>
                <hr />
                <div className="small text-secondary">{task.usuario}</div>
                <div className="small text-secondary">{task.proyecto}</div>
              </div>
            ))}
            {!filtered.length && <div className="leader-empty">No hay tareas para mostrar.</div>}
          </div>
        )}
      </div>

      <TaskFormModal show={mode === "create" || mode === "edit"} title={mode === "create" ? "Agregar Tarea" : "Editar Tarea"} onClose={close} onSubmit={handleSave} task={selectedTask} projects={projects} users={mappedUsers} submitting={submitting} />
      <DeleteTaskModal show={mode === "delete"} task={selectedTask} onClose={close} onConfirm={handleDelete} submitting={submitting} />
    </div>
  );
}

function TaskFormModal({ show, title, onClose, onSubmit, task, projects, users, submitting }) {
  const [form, setForm] = useState({ nombre: "", prioridad: "ALTA", estado: "PENDIENTE", usuarioId: "", proyectoId: "", fechaFin: "", descripcion: "" });
  useEffect(() => {
    setForm({
      nombre: task?.nombre || "",
      prioridad: task?.prioridad || "ALTA",
      estado: task?.estado || "PENDIENTE",
      usuarioId: task?.usuarioId ? String(task.usuarioId) : "",
      proyectoId: task?.proyectoId ? String(task.proyectoId) : (projects[0]?.idProyecto || projects[0]?.id || ""),
      fechaFin: task?.fechaFin || "",
      descripcion: task?.descripcion || "",
    });
  }, [task, show, projects]);
  if (!show) return null;
  return (
    <Modal show={show} title={title} onClose={onClose}>
      <form className="row g-3" onSubmit={(e)=>{e.preventDefault(); onSubmit(form);}}>
        <Field label="Nombre de la tarea" value={form.nombre} onChange={(v)=>setForm({...form,nombre:v})} />
        <SelectField label="Prioridad" value={form.prioridad} onChange={(v)=>setForm({...form,prioridad:v})} options={["ALTA","MEDIA","BAJA"]} col="col-md-6" />
        <SelectField label="Estado" value={form.estado} onChange={(v)=>setForm({...form,estado:v})} options={["PENDIENTE","EN PROGRESO","TERMINADO"]} col="col-md-6" />
        <SelectField label="Asignar a Usuario" value={form.usuarioId} onChange={(v)=>setForm({...form,usuarioId:v})} options={users.map(u=>({label:u.nombre,value:String(u.id)}))} col="col-md-6" />
        <SelectField label="Proyecto" value={form.proyectoId} onChange={(v)=>setForm({...form,proyectoId:v})} options={projects.map(p=>({label:p.nombre||p.nombreProyecto,value:String(p.idProyecto||p.id)}))} col="col-md-6" />
        <Field label="Fecha de fin" type="date" value={form.fechaFin} onChange={(v)=>setForm({...form,fechaFin:v})} col="col-md-6" />
        <div className="col-12"><label className="form-label fw-semibold">Descripción</label><textarea className="form-control" rows="3" value={form.descripcion} onChange={(e)=>setForm({...form,descripcion:e.target.value})}></textarea></div>
        <div className="col-12 text-end mt-4"><button type="button" className="btn btn-outline-secondary me-2" onClick={onClose}>Cancelar</button><button className="btn btn-success" disabled={submitting}>{submitting ? 'Guardando...' : title}</button></div>
      </form>
    </Modal>
  );
}

function DeleteTaskModal({ show, task, onClose, onConfirm, submitting }) {
  return (
    <Modal show={show} title="Eliminar tarea" onClose={onClose} maxWidth={560}>
      <div className="text-center fs-4 mb-4">¿Estas seguro de que deseas eliminar la tarea “{task?.nombre || ''}”?</div>
      <div className="d-flex justify-content-center gap-3">
        <button className="btn btn-danger px-4" onClick={onConfirm} disabled={submitting}>Eliminar</button>
        <button className="btn btn-success px-4" onClick={onClose}>Cancelar</button>
      </div>
    </Modal>
  );
}

function Field({ label, value, onChange, col = "col-12", type = "text" }) {
  return <div className={col}><label className="form-label fw-semibold">{label}</label><input type={type} className="form-control" value={value} onChange={(e)=>onChange(e.target.value)} /></div>;
}
function SelectField({ label, value, onChange, options, col = "col-12" }) {
  const opts = options.map((o) => typeof o === 'string' ? {label:o, value:o} : o);
  return <div className={col}><label className="form-label fw-semibold">{label}</label><select className="form-select" value={value} onChange={(e)=>onChange(e.target.value)}>{opts.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></div>;
}
