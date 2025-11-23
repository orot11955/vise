import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

import { MainLayout } from '../components/Layout';

import { DashboardPage } from '../page/DashboardPage';
import { ProjectsPage } from '../page/ProjectsPage';
import { UtilitiesPage } from '../page/UtilitiesPage';
import { SettingsPage } from '../page/SettingsPage';
import { NotFoundPage } from '../page/NotFoundPage';
import { SetupDockerPage } from '../page/SetupDockerPage';
import { SetupCompletePage } from '../page/SetupCompletePage';

import type { DockerEnvStatus } from '../shared/types/docker';

export function AppRouter() {
  const [env, setEnv] = useState<DockerEnvStatus | null>(null);

  useEffect(() => {
    window.vise.checkDockerEnv().then((res) => {
      setEnv(res);
    });
  }, []);

  useEffect(() => {
    const fetchEnv = () => {
      window.vise.checkDockerEnv().then(setEnv);
    };

    fetchEnv();

    const interval = setInterval(fetchEnv, 5000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!window.vise.onDockerStateChanged) return;

    window.vise.onDockerStateChanged(() => {
      window.vise.checkDockerEnv().then(setEnv);
    });
  }, []);

  if (!env) {
    return <div style={{ padding: 24 }}>환경을 확인하는 중입니다...</div>;
  }

  const needSetup =
    !env.hasBrew || !env.hasDocker || !env.hasColima || !env.hasSocket;

  return (
    <Routes>
      <Route
        path="/setup/docker"
        element={
          needSetup ? (
            <SetupDockerPage status={env} />
          ) : (
            <Navigate to="/" replace />
          )
        }
      />

      <Route
        path="/setup/complete"
        element={
          <SetupCompletePage />
        }
      />

      <Route element={<MainLayout />}>
        <Route
          path="/"
          element={
            needSetup ? <Navigate to="/setup/docker" replace /> : <DashboardPage />
          }
        />
        <Route
          path="/projects"
          element={
            needSetup ? <Navigate to="/setup/docker" replace /> : <ProjectsPage />
          }
        />
        <Route
          path="/records"
          element={
            needSetup ? <Navigate to="/setup/docker" replace /> : <UtilitiesPage />
          }
        />
        <Route
          path="/settings"
          element={
            needSetup ? <Navigate to="/setup/docker" replace /> : <SettingsPage />
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}