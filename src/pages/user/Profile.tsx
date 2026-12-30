import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, User } from 'lucide-react';
import LevelOverview from '../../components/LevelOverview';
import LevelsTable from '../../components/LevelsTable';
import PersonalDataForm from '../../components/profile/PersonalDataForm';
import type { SavedProfile } from '../../utils/profileOptions';
import { useLoanLevels } from '../../hooks/useLoanLevels';

interface UserProfile extends SavedProfile {
  id: string;
  email: string;
  name?: string;
  role: string;
  creditLimit: string | number;
  currentRate: string | number;
  points: number;
  level: string;
  createdAt: string;
}

const API = import.meta.env.VITE_API_URL;

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('token')}` };
}

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Tabla de niveles configurada por el SUPER_ADMIN (GET /loan-levels)
  const { levels } = useLoanLevels();

  const fetchProfile = useCallback(async () => {
    try {
      const { data } = await axios.get<UserProfile>(`${API}/users/me`, { headers: authHeaders() });
      setProfile(data);
    } catch {
      toast.error('No se pudo cargar el perfil');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void fetchProfile(); }, [fetchProfile]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20 text-text-secondary">
        Cargando perfil...
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="p-4 sm:p-8 text-white font-sans max-w-4xl mx-auto">
      <button
        // 'default' = se entró directo por URL: no hay página anterior dentro de la app
        onClick={() => { if (location.key === 'default') navigate('/dashboard'); else navigate(-1); }}
        className="flex items-center gap-2 text-text-secondary hover:text-white transition-colors mb-8 font-medium"
      >
        <ArrowLeft size={18} />
        Regresar
      </button>

      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
          <User size={32} className="text-brand-green-light" />
          Mi Perfil
        </h1>
        <p className="text-text-secondary mt-2">Tus datos, historial crediticio y progreso de nivel</p>
      </div>

      <LevelOverview
        level={profile.level}
        points={profile.points}
        creditLimit={profile.creditLimit}
        currentRate={profile.currentRate}
        levels={levels}
      />

      <PersonalDataForm
        profile={profile}
        onSaved={(data) => setProfile((prev) => (prev ? { ...prev, ...data } : prev))}
      />

      <LevelsTable levels={levels} currentLevel={profile.level} />
    </div>
  );
}
