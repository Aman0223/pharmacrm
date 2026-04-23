import { useAppSelector } from './hooks'
import Sidebar from './components/layout/Sidebar'
import Topbar from './components/layout/Topbar'
import LogInteractionScreen from './components/form/LogInteractionScreen'
import Dashboard from './components/Dashboard'
import HCPHistory from './components/HCPHistory'
import { Toast } from './components/ui'

export default function App() {
  const activeTab    = useAppSelector(s => s.ui.activeTab)
  const notification = useAppSelector(s => s.ui.notification)

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Topbar />

        <main className="flex-1 overflow-hidden">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'log'       && <LogInteractionScreen />}
          {activeTab === 'history'   && <HCPHistory />}
        </main>
      </div>

      <Toast notification={notification} />
    </div>
  )
}
