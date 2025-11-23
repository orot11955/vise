const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("vise", {
  closeWindow() {
    ipcRenderer.send("vise:close-window");
  },

  runCli(name, args = []) {
    return ipcRenderer.invoke("run-cli", { name, args });
  },

  checkDockerEnv() {
    return ipcRenderer.invoke("check-docker-env");
  },

  initDockerEnv() {
    return ipcRenderer.invoke("init-docker-env");
  },

  onInitDockerEnvLog(callback) {
    ipcRenderer.on("init-docker-env-log", (_event, line) => {
      callback(line);
    });
  },

  onDockerStateChanged(callback) {
    ipcRenderer.on("docker-state-changed", (_event, data) => {
      callback(data);
    });
  },

  importProject() {
    return ipcRenderer.invoke("import-project");
  },

  getProjects() {
    return ipcRenderer.invoke("get-projects");
  },

  startProject(projectId, mode = "prod") {
    if (mode === "dev") {
      return ipcRenderer.invoke("start-project-dev", projectId);
    }
    return ipcRenderer.invoke("start-project", projectId);
  },

  stopProject(projectId) {
    return ipcRenderer.invoke("stop-project", projectId);
  },

  buildProjectArtifact(projectId) {
    return ipcRenderer.invoke("build-project-artifact", projectId);
  },

  saveBuildArtifact(artifactPath) {
    return ipcRenderer.invoke("save-build-artifact", artifactPath);
  },

  deleteProject(projectId) {
    return ipcRenderer.invoke("delete-project", projectId);
  },


  getUtilities() {
    return ipcRenderer.invoke("utils:get-all");
  },

  startUtility(id) {
    return ipcRenderer.invoke("utils:start", id);
  },

  stopUtility(id) {
    return ipcRenderer.invoke("utils:stop", id);
  },

  resetUtility(id) {
    return ipcRenderer.invoke("utils:reset", id);
  },

  openUtilityPath(id, kind) {
    return ipcRenderer.invoke("utils:open-path", id, kind);
  },

  getProjectLogs(projectId, options = {}) {
    const { mode, tail } = options;
    return ipcRenderer.invoke("get-project-logs", { projectId, mode, tail });
  },

  getUtilityLogs(id, options = {}) {
    const { tail } = options;
    return ipcRenderer.invoke("utils:get-logs", { id, tail });
  },

  getEnv() {
    return ipcRenderer.invoke("get-env");
  },
});