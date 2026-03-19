import { useEffect, useMemo, useState } from "react";
import "./leader.css";
import { getMyProjects, updateProject } from "../../../api/projectService";
import { getTeams, getTeamMembers } from "../../../api/teamService";
import { createUser, updateUser, deleteUser } from "../../../api/userService";

function fullName(user) {
  return [user?.nombre, user?.apellidoPaterno, user?.apellidoMaterno].filter(Boolean).join(" ").trim();
}

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("") || "U";
}

function BasicModal({ show, title, children, onClose, maxWidth = 900 }) {
  if (!show) return null;
  return (
    <div className="custom-modal-backdrop" style={{ zIndex: 1050 }}>
      <div className="custom-materials-modal project-modal" style={{ maxWidth: `${maxWidth}px`, position: "relative" }}>
        <button
          type="button"
          className="btn-close"
          onClick={onClose}
          style={{ position: "absolute", top: 20, right: 20 }}
        ></button>
        <div className="d-flex align-items-center gap-2 mb-4">
          <h2 className="modal-title-custom m-0">{title}</h2>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function LeaderHome() {
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]);
  const [team, setTeam] = useState(null);
  const [members, setMembers] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [projectMode, setProjectMode] = useState("");
  const [memberMode, setMemberMode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const currentUserId = Number(sessionStorage.getItem("idUsuario") || 0);

  const loadData = async () => {
    try {
      setLoading(true);
      const [projectsResponse, teamsResponse] = await Promise.all([
        getMyProjects(),
        getTeams(),
      ]);

      const projectsData = Array.isArray(projectsResponse?.data)
        ? projectsResponse.data
        : Array.isArray(projectsResponse)
        ? projectsResponse
        : [];

      const allTeams = Array.isArray(teamsResponse?.data)
        ? teamsResponse.data
        : Array.isArray(teamsResponse)
        ? teamsResponse
        : [];

      const myTeam = allTeams.find((t) => {
        const liderId = Number(t?.lider?.idUsuario || t?.lider?.id || t?.usuarioLider?.idUsuario || t?.usuarioLider?.id || 0);
        return liderId === currentUserId;
      }) || null;

      setProjects(projectsData);
      setTeam(myTeam);

      if (myTeam?.idEquipo || myTeam?.id) {
        const membersResponse = await getTeamMembers(myTeam.idEquipo || myTeam.id);
        const membersData = Array.isArray(membersResponse?.data)
          ? membersResponse.data
          : Array.isArray(membersResponse)
          ? membersResponse
          : [];
        setMembers(membersData);
      } else {
        setMembers([]);
      }
    } catch (error) {
      console.error("Error cargando vista líder:", error);
      setProjects([]);
      setTeam(null);
      setMembers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const mappedProjects = useMemo(() => {
    return projects.map((p) => ({
      id: p?.idProyecto || p?.id,
      nombre: p?.nombre || p?.nombreProyecto || "Sin nombre",
      descripcion: p?.descripcion || p?.objetivo || "Sin descripción",
      progreso: Number(p?.porcentajeAvance ?? p?.avance ?? p?.progress ?? 0),
      estado: p?.estado || p?.estatus || "PENDIENTE",
      inicio: p?.fechaInicio || "—",
      fin: p?.fechaFin || "—",
      presupuesto: p?.presupuestoTotal || 0,
      logo: p?.logo || "",
      raw: p,
    }));
  }, [projects]);

  const mappedMembers = useMemo(() => {
    return members.map((m) => ({
      id: m?.idUsuario || m?.id,
      nombre: fullName(m) || m?.nombre || "Sin nombre",
      username: m?.username || "",
      correo: m?.correo || "",
      rol: m?.rol || "Integrante",
      salario: m?.salario || "",
      fechaRegistro: m?.fechaRegistro || "",
      raw: m,
    }));
  }, [members]);

  const openProject = (mode, project) => { setProjectMode(mode); setSelectedProject(project); };
  const openMember = (mode, member = null) => { setMemberMode(mode); setSelectedMember(member); };
  const closeProject = () => { setProjectMode(""); setSelectedProject(null); };
  const closeMember = () => { setMemberMode(""); setSelectedMember(null); };

  const handleSaveProject = async (form) => {
    if (!selectedProject?.id) return;
    try {
      setSubmitting(true);
      await updateProject(selectedProject.id, {
        ...selectedProject.raw,
        nombre: form.nombre,
        descripcion: form.descripcion,
        fechaInicio: form.fechaInicio,
        fechaFin: form.fechaFin,
        presupuestoTotal: Number(form.presupuesto || 0),
        logo: form.logo,
      });
      closeProject();
      await loadData();
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "No se pudo actualizar el proyecto.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateMember = async (form) => {
    try {
      setSubmitting(true);
      await createUser(form);
      closeMember();
      await loadData();
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "No se pudo crear el integrante.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateMember = async (form) => {
    if (!selectedMember?.id) return;
    try {
      setSubmitting(true);
      await updateUser(selectedMember.id, form);
      closeMember();
      await loadData();
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "No se pudo actualizar el integrante.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!selectedMember?.id) return;
    try {
      setSubmitting(true);
      await deleteUser(selectedMember.id);
      closeMember();
      await loadData();
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "No se pudo eliminar el integrante.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="leader-page">
      <div className="leader-section">
        <div className="leader-title"><i className="bi bi-house-fill"></i> Inicio</div>

        <div className="leader-subtitle">Proyectos</div>
        {loading ? (
          <div className="leader-empty">Cargando proyectos...</div>
        ) : mappedProjects.length === 0 ? (
          <div className="leader-empty">No tienes proyectos asignados.</div>
        ) : (
          <div className="leader-grid">
            {mappedProjects.map((project) => (
              <div key={project.id} className="leader-project-card">
                <h5>{project.nombre}</h5>
                <div className="leader-project-desc">{project.descripcion}</div>
                <div className="small text-secondary mt-2">Progreso:</div>
                <div className="leader-progress-track mt-1">
                  <div className="leader-progress-bar" style={{ width: `${Math.min(project.progreso, 100)}%` }}></div>
                </div>
                <div className="leader-meta-row"><span>{project.estado}</span><strong>{project.progreso}%</strong></div>
                <div className="leader-meta-row"><span>Inicio: {project.inicio}</span><span>Fin: {project.fin}</span></div>
                <div className="leader-action-row mt-3">
                  <button className="leader-btn-primary" onClick={() => openProject("view", project)}>Ver más</button>
                  <button className="leader-btn-primary" onClick={() => openProject("edit", project)}>Editar</button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="d-flex align-items-center justify-content-between mt-5 mb-3 flex-wrap gap-2">
          <div className="leader-subtitle m-0">Miembros del Equipo</div>
          <div className="d-flex gap-2 flex-wrap">
            <button className="leader-btn-primary" onClick={() => openMember("create")}>+ Crear Integrante</button>
          </div>
        </div>
        {loading ? (
          <div className="leader-empty">Cargando integrantes...</div>
        ) : mappedMembers.length === 0 ? (
          <div className="leader-empty">No hay integrantes para mostrar.</div>
        ) : (
          <div className="leader-grid">
            {mappedMembers.map((member) => (
              <div className="leader-member-card" key={member.id}>
                <div className="leader-member-avatar">{initials(member.nombre)}</div>
                <h6>{member.nombre}</h6>
                <p>{member.rol}</p>
                <div className="leader-action-row">
                  <button className="btn btn-sm btn-success" onClick={() => openMember("view", member)}>Ver</button>
                  <button className="btn btn-sm btn-success" onClick={() => openMember("edit", member)}>Editar</button>
                </div>
                <div className="leader-action-row mt-2">
                  <button className="btn btn-sm btn-danger" onClick={() => openMember("delete", member)}>Eliminar</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ProjectViewModal show={projectMode === "view"} project={selectedProject} onClose={closeProject} />
      <ProjectEditModal show={projectMode === "edit"} project={selectedProject} onClose={closeProject} onSave={handleSaveProject} submitting={submitting} />
      <MemberViewModal show={memberMode === "view"} member={selectedMember} onClose={closeMember} />
      <MemberFormModal show={memberMode === "create"} title="Crear Integrante" onClose={closeMember} onSubmit={handleCreateMember} submitting={submitting} />
      <MemberFormModal show={memberMode === "edit"} title="Editar Integrante" member={selectedMember} onClose={closeMember} onSubmit={handleUpdateMember} submitting={submitting} />
      <DeleteMemberModal show={memberMode === "delete"} member={selectedMember} onClose={closeMember} onConfirm={handleDeleteMember} submitting={submitting} />
    </div>
  );
}

function ProjectViewModal({ show, project, onClose }) {
  return (
    <BasicModal show={show} title={<><i className="bi bi-folder-fill me-2"></i>Ver Proyecto</>} onClose={onClose} maxWidth={750}>
      {project && (
        <div className="row g-3">
          <ReadField label="Nombre del Proyecto" value={project.nombre} />
          <ReadField label="Presupuesto" value={project.presupuesto} />
          <ReadField label="Fecha de inicio" value={project.inicio} col="col-md-6" />
          <ReadField label="Fecha de fin" value={project.fin} col="col-md-6" />
          <ReadField label="Descripción" value={project.descripcion} />
          <ReadField label="Logo" value={project.logo || "—"} />
        </div>
      )}
      <div className="text-end mt-4"><button className="btn btn-outline-secondary" onClick={onClose}>Cerrar</button></div>
    </BasicModal>
  );
}

function ProjectEditModal({ show, project, onClose, onSave, submitting }) {
  const [form, setForm] = useState({ nombre: "", presupuesto: "", fechaInicio: "", fechaFin: "", descripcion: "", logo: "" });
  useEffect(() => {
    if (project) {
      setForm({
        nombre: project.nombre || "",
        presupuesto: project.presupuesto || "",
        fechaInicio: project.inicio || "",
        fechaFin: project.fin || "",
        descripcion: project.descripcion || "",
        logo: project.logo || "",
      });
    }
  }, [project]);
  return (
    <BasicModal show={show} title={<><i className="bi bi-pencil-square me-2"></i>Editar Proyecto</>} onClose={onClose} maxWidth={800}>
      <form className="row g-3" onSubmit={(e)=>{e.preventDefault(); onSave(form);}}>
        <InputField label="Nombre del Proyecto" value={form.nombre} onChange={(v)=>setForm({...form,nombre:v})} />
        <InputField label="Presupuesto" type="number" value={form.presupuesto} onChange={(v)=>setForm({...form,presupuesto:v})} />
        <InputField label="Fecha de inicio" type="date" value={form.fechaInicio} onChange={(v)=>setForm({...form,fechaInicio:v})} col="col-md-6" />
        <InputField label="Fecha de fin" type="date" value={form.fechaFin} onChange={(v)=>setForm({...form,fechaFin:v})} col="col-md-6" />
        <TextAreaField label="Descripción" value={form.descripcion} onChange={(v)=>setForm({...form,descripcion:v})} />
        <InputField label="Logo" value={form.logo} onChange={(v)=>setForm({...form,logo:v})} />
        <div className="col-12 text-end mt-4">
          <button type="button" className="btn btn-outline-secondary me-2" onClick={onClose}>Cancelar</button>
          <button className="btn btn-success" disabled={submitting}>{submitting ? "Guardando..." : "Guardar proyecto"}</button>
        </div>
      </form>
    </BasicModal>
  );
}

function MemberViewModal({ show, member, onClose }) {
  return (
    <BasicModal show={show} title={<><i className="bi bi-person-fill me-2"></i>Ver Integrante</>} onClose={onClose} maxWidth={780}>
      {member && (
        <div className="row g-3">
          <ReadField label="Nombre(s)" value={member.raw?.nombre || member.nombre} col="col-md-6" />
          <ReadField label="Apellido Paterno" value={member.raw?.apellidoPaterno || "—"} col="col-md-6" />
          <ReadField label="Apellido Materno" value={member.raw?.apellidoMaterno || "—"} col="col-md-6" />
          <ReadField label="Nombre de Usuario" value={member.username || "—"} col="col-md-6" />
          <ReadField label="Correo" value={member.correo || "—"} col="col-md-6" />
          <ReadField label="Rol" value={member.rol || "INTEGRANTE"} col="col-md-6" />
          <ReadField label="Fecha de ingreso" value={member.fechaRegistro || "—"} col="col-md-6" />
          <ReadField label="Salario (quincenal)" value={member.salario || "—"} col="col-md-6" />
        </div>
      )}
      <div className="text-end mt-4"><button className="btn btn-outline-secondary" onClick={onClose}>Cerrar</button></div>
    </BasicModal>
  );
}

function MemberFormModal({ show, title, member, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState({ nombre: "", apellidoPaterno: "", apellidoMaterno: "", correo: "", username: "", password: "", salario: "", rol: "INTEGRANTE" });
  useEffect(() => {
    setForm({
      nombre: member?.raw?.nombre || "",
      apellidoPaterno: member?.raw?.apellidoPaterno || "",
      apellidoMaterno: member?.raw?.apellidoMaterno || "",
      correo: member?.correo || "",
      username: member?.username || "",
      password: "",
      salario: member?.salario || "",
      rol: member?.rol || "INTEGRANTE",
    });
  }, [member, show]);
  return (
    <BasicModal show={show} title={<><i className="bi bi-person-fill me-2"></i>{title}</>} onClose={onClose} maxWidth={860}>
      <form className="row g-3" onSubmit={(e)=>{e.preventDefault(); onSubmit(form);}}>
        <InputField label="Nombre(s)*" value={form.nombre} onChange={(v)=>setForm({...form,nombre:v})} col="col-md-6" />
        <InputField label="Apellido Paterno*" value={form.apellidoPaterno} onChange={(v)=>setForm({...form,apellidoPaterno:v})} col="col-md-6" />
        <InputField label="Apellido Materno" value={form.apellidoMaterno} onChange={(v)=>setForm({...form,apellidoMaterno:v})} col="col-md-6" />
        <InputField label="Nombre de Usuario*" value={form.username} onChange={(v)=>setForm({...form,username:v})} col="col-md-6" />
        <InputField label="Correo*" type="email" value={form.correo} onChange={(v)=>setForm({...form,correo:v})} col="col-md-6" />
        <InputField label="Rol" value={form.rol} onChange={(v)=>setForm({...form,rol:v})} col="col-md-6" />
        <InputField label="Contraseña" type="text" value={form.password} onChange={(v)=>setForm({...form,password:v})} col="col-md-6" />
        <InputField label="Salario (quincenal)" type="number" value={form.salario} onChange={(v)=>setForm({...form,salario:v})} col="col-md-6" />
        <div className="col-12 text-end mt-4">
          <button type="button" className="btn btn-outline-secondary me-2" onClick={onClose}>Cancelar</button>
          <button className="btn btn-success" disabled={submitting}>{submitting ? "Guardando..." : title}</button>
        </div>
      </form>
    </BasicModal>
  );
}

function DeleteMemberModal({ show, member, onClose, onConfirm, submitting }) {
  return (
    <BasicModal show={show} title={<><i className="bi bi-person-fill me-2"></i>Eliminar integrante</>} onClose={onClose} maxWidth={620}>
      <div className="text-center fs-4 mb-4">¿Estas seguro que deseas eliminar a {member?.nombre || "este integrante"}?</div>
      <div className="d-flex justify-content-center gap-3">
        <button className="btn btn-danger px-4" onClick={onConfirm} disabled={submitting}>Eliminar</button>
        <button className="btn btn-success px-4" onClick={onClose}>Cancelar</button>
      </div>
    </BasicModal>
  );
}

function ReadField({ label, value, col = "col-12" }) {
  return <div className={col}><label className="form-label fw-semibold">{label}</label><input className="form-control" value={value ?? ""} readOnly /></div>;
}
function InputField({ label, value, onChange, col = "col-12", type = "text" }) {
  return <div className={col}><label className="form-label fw-semibold">{label}</label><input type={type} className="form-control" value={value ?? ""} onChange={(e)=>onChange(e.target.value)} /></div>;
}
function TextAreaField({ label, value, onChange, col = "col-12" }) {
  return <div className={col}><label className="form-label fw-semibold">{label}</label><textarea className="form-control" rows="3" value={value ?? ""} onChange={(e)=>onChange(e.target.value)} /></div>;
}
