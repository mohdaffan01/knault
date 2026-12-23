import { ENABLE_WEB_AUTH_LANDING } from './config/appMode';
import { AuthPage } from './features/auth/AuthPage';
import { LandingPage } from './features/auth/LandingPage';
import { useAuthSession } from './features/auth/useAuthSession';
import { NotesView } from './features/documents/NotesView';
import { KnowledgeGraphView } from './features/graph/KnowledgeGraphView';
import { CreatedNotesView } from './features/notes/CreatedNotesView';
import { useVaultState } from './hooks/useVaultState';
import { AppLayout } from './layouts/AppLayout';

export function App() {
  const vault = useVaultState();
  const auth = useAuthSession();

  if (ENABLE_WEB_AUTH_LANDING && !auth.isAuthenticated) {
    if (auth.view === 'landing') {
      return (
        <LandingPage
          theme={vault.theme}
          onToggleTheme={vault.handleToggleTheme}
          onGoToLogin={() => auth.setView('login')}
          onGoToSignup={() => auth.setView('signup')}
        />
      );
    }

    return (
      <AuthPage
        mode={auth.view === 'signup' ? 'signup' : 'login'}
        onSwitchMode={(nextMode) => auth.setView(nextMode)}
        onBackToLanding={() => auth.setView('landing')}
        onLogin={auth.loginWithEmail}
        onSignup={auth.signupWithEmail}
        onGoogleAuth={auth.loginWithGoogle}
      />
    );
  }

  return (
    <AppLayout
      vault={vault}
      onLogout={ENABLE_WEB_AUTH_LANDING ? auth.logout : undefined}
    >
      {vault.activeGraph ? (
        <KnowledgeGraphView
          graph={vault.activeGraph}
          sidebarCollapsed={vault.sidebarCollapsed}
          defaultDocumentId={
            vault.folders.find((f) => f.id === vault.activeGraph?.folderId)
              ?.documents[0]?.id ?? null
          }
          onMakeNotes={vault.handleMakeNotes}
          onOpenCreatedNotes={vault.handleOpenCreatedNotes}
          onBack={() => vault.setActiveGraph(null)}
        />
      ) : vault.activeSection === 'created-notes' ? (
        <CreatedNotesView
          notes={vault.createdNotes}
          selectedNoteId={vault.selectedNoteId}
          onSelectNote={vault.setSelectedNoteId}
          onDeleteNote={vault.handleDeleteCreatedNote}
        />
      ) : (
        <NotesView
          folders={vault.folders}
          selectedFolderId={vault.selectedFolderId}
          processingFolders={vault.processingFolders}
          onSelectFolder={(id) => {
            vault.setSelectedFolderId(id);
            vault.setActiveGraph(null);
          }}
          onOpenUpload={vault.handleOpenUpload}
          onOpenGraph={vault.handleOpenGraph}
          onDeleteDocument={vault.handleDeleteDocument}
          onDeleteFolder={vault.handleDeleteFolder}
        />
      )}
    </AppLayout>
  );
}

export default App;
