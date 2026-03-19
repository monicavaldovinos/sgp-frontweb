import { useEffect, useMemo, useState } from "react";
import "./home.css";
import { getUsers, getTeams, getProjects } from "../../../api/homeService";
import SummaryCard from "./components/SummaryCard";
import ProjectCard from "./components/ProjectCard";
import ProjectFilters from "./components/ProjectFilters";

export default function Home() {
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("todos");

  const rol = (sessionStorage.getItem("rol") || "").toUpperCase();
  const isAdmin = rol.includes("ADMIN");
  const isLeader = rol.includes("LIDER");
  const isIntegrante =
    rol.includes("INTEGRANTE") || rol.includes("USUARIO");

  const handleLoadDashboard = async () => {
    try {
      setLoading(true);

      // ADMIN: usuarios + equipos + proyectos
      if (isAdmin) {
        const [usersResponse, teamsResponse, projectsResponse] =
          await Promise.all([getUsers(), getTeams(), getProjects()]);

        const usersData = usersResponse?.data || usersResponse || [];
        const teamsData = teamsResponse?.data || teamsResponse || [];
        const projectsData = projectsResponse?.data || projectsResponse || [];

        console.log("usersResponse:", usersResponse);
        console.log("teamsResponse:", teamsResponse);
        console.log("projectsResponse:", projectsResponse);

        setUsers(Array.isArray(usersData) ? usersData : []);
        setTeams(Array.isArray(teamsData) ? teamsData : []);
        setProjects(Array.isArray(projectsData) ? projectsData : []);
        return;
      }

      // LÍDER / INTEGRANTE: no pedir usuarios
      const [teamsResponse, projectsResponse] = await Promise.all([
        getTeams(),
        getProjects(),
      ]);

      const teamsData = teamsResponse?.data || teamsResponse || [];
      const projectsData = projectsResponse?.data || projectsResponse || [];

      console.log("teamsResponse:", teamsResponse);
      console.log("projectsResponse:", projectsResponse);

      setUsers([]);
      setTeams(Array.isArray(teamsData) ? teamsData : []);
      setProjects(Array.isArray(projectsData) ? projectsData : []);
    } catch (error) {
      console.error("Error al cargar dashboard:", error);
      setUsers([]);
      setTeams([]);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleLoadDashboard();
  }, []);

  const leadersCount = useMemo(() => {
    const uniqueLeaders = new Set();

    // Primero sacar líderes desde equipos
    if (Array.isArray(teams) && teams.length > 0) {
      teams.forEach((team) => {
        const leaderId =
          team?.lider?.idUsuario ||
          team?.lider?.id ||
          team?.leader?.idUsuario ||
          team?.leader?.id ||
          team?.usuarioLider?.idUsuario ||
          team?.usuarioLider?.id ||
          team?.idLider;

        const leaderName =
          team?.lider?.nombre ||
          team?.lider?.name ||
          team?.leader?.nombre ||
          team?.leader?.name ||
          team?.usuarioLider?.nombre ||
          team?.usuarioLider?.name ||
          team?.nombreLider;

        if (leaderId !== undefined && leaderId !== null) {
          uniqueLeaders.add(String(leaderId));
        } else if (leaderName) {
          uniqueLeaders.add(String(leaderName).trim().toLowerCase());
        }
      });

      if (uniqueLeaders.size > 0) {
        return uniqueLeaders.size;
      }
    }

    // Solo ADMIN normalmente traerá users
    if (Array.isArray(users) && users.length > 0) {
      users.forEach((user) => {
        const roleName =
          user?.rol?.nombre ||
          user?.rol?.name ||
          user?.role?.nombre ||
          user?.role?.name ||
          user?.nombreRol ||
          user?.rol ||
          user?.role ||
          "";

        const normalizedRole = String(roleName)
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();

        if (
          normalizedRole.includes("lider") ||
          normalizedRole.includes("leader")
        ) {
          const userId = user?.idUsuario || user?.id;
          const userName = user?.nombre || user?.name || user?.username;

          if (userId !== undefined && userId !== null) {
            uniqueLeaders.add(String(userId));
          } else if (userName) {
            uniqueLeaders.add(String(userName).trim().toLowerCase());
          }
        }
      });
    }

    // Si es líder y no hubo usuarios, mínimo cuenta 1 si tiene equipos
    if (uniqueLeaders.size === 0 && isLeader && teams.length > 0) {
      return 1;
    }

    return uniqueLeaders.size;
  }, [users, teams, isLeader]);

  const formattedProjects = useMemo(() => {
    return projects.map((project) => {
      const name =
        project?.nombreProyecto ||
        project?.nombre ||
        project?.title ||
        "Sin nombre";

      const team =
        project?.equipo?.nombreEquipo ||
        project?.equipo?.nombre ||
        project?.team?.nombreEquipo ||
        project?.team?.nombre ||
        "Sin equipo";

      const budget =
        Number(
          project?.presupuestoTotal ??
            project?.presupuesto ??
            project?.monto ??
            0
        ) || 0;

      const progress =
        Number(
          project?.porcentajeAvance ??
            project?.avance ??
            project?.progress ??
            0
        ) || 0;

      let status = "estable";

      const backendStatus =
        project?.estado ||
        project?.estatus ||
        project?.status ||
        "";

      if (
        String(backendStatus).toLowerCase().includes("riesgo") ||
        progress < 40
      ) {
        status = "riesgo";
      }

      return {
        id: project?.idProyecto || project?.id || Math.random(),
        name,
        team,
        budget,
        progress,
        status,
        budgetFormatted: budget.toLocaleString("es-MX", {
          style: "currency",
          currency: "MXN",
        }),
      };
    });
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return formattedProjects.filter((project) => {
      const matchesSearch =
        project.name.toLowerCase().includes(search.toLowerCase()) ||
        project.team.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        selectedStatus === "todos" || project.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [formattedProjects, search, selectedStatus]);

  return (
    <div className="home-page">
      <div className="home-header">
        <h2>
          <i className="bi bi-house-fill"></i> Inicio
        </h2>
      </div>

      <div className="summary-grid">
        <SummaryCard
          icon={<i className="bi bi-person-fill"></i>}
          title="Líderes"
          value={loading ? "..." : leadersCount}
        />

        <SummaryCard
          icon={<i className="bi bi-people-fill"></i>}
          title="Equipos"
          value={loading ? "..." : teams.length}
        />

        <SummaryCard
          icon={<i className="bi bi-folder-fill"></i>}
          title="Proyectos"
          value={loading ? "..." : projects.length}
          variant="projects"
        />
      </div>

      <section className="projects-section">
        <h3>Proyectos activos</h3>

        <ProjectFilters
          search={search}
          setSearch={setSearch}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
        />

        {loading ? (
          <div className="empty-state">Cargando proyectos...</div>
        ) : filteredProjects.length === 0 ? (
          <div className="empty-state">No hay proyectos para mostrar.</div>
        ) : (
          <div className="projects-grid">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}