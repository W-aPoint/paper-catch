import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Layout from '@/components/Layout'
import Settings from '@/pages/Settings'
import Tasks from '@/pages/Tasks'
import TaskEditor from '@/pages/TaskEditor'
import Papers from '@/pages/Papers'
import SyncJobs from '@/pages/SyncJobs'

const queryClient = new QueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/tasks" replace />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="tasks/new" element={<TaskEditor />} />
            <Route path="tasks/:id/edit" element={<TaskEditor />} />
            <Route path="papers" element={<Papers />} />
            <Route path="sync-jobs" element={<SyncJobs />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
