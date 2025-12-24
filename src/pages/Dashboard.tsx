import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Users, GraduationCap, Music, DoorOpen, Calendar, AlertCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalRooms: number;
  activeEnrollments: number;
  expiringEnrollments: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [
          studentsResult,
          activeStudentsResult,
          teachersResult,
          coursesResult,
          roomsResult,
          enrollmentsResult,
          expiringResult,
        ] = await Promise.all([
          supabase.from('students').select('id', { count: 'exact', head: true }),
          supabase.from('students').select('id', { count: 'exact', head: true }).eq('active', true),
          supabase.from('teachers').select('id', { count: 'exact', head: true }).eq('active', true),
          supabase.from('courses').select('id', { count: 'exact', head: true }).eq('active', true),
          supabase.from('rooms').select('id', { count: 'exact', head: true }).eq('active', true),
          supabase.from('enrollments').select('id', { count: 'exact', head: true }).eq('status', 'active'),
          supabase
            .from('enrollments')
            .select('id', { count: 'exact', head: true })
            .eq('status', 'active')
            .lte('end_date', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]),
        ]);

        setStats({
          totalStudents: studentsResult.count ?? 0,
          activeStudents: activeStudentsResult.count ?? 0,
          totalTeachers: teachersResult.count ?? 0,
          totalCourses: coursesResult.count ?? 0,
          totalRooms: roomsResult.count ?? 0,
          activeEnrollments: enrollmentsResult.count ?? 0,
          expiringEnrollments: expiringResult.count ?? 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  const statCards = [
    {
      title: 'Alunos Ativos',
      value: stats?.activeStudents ?? 0,
      total: stats?.totalStudents ?? 0,
      description: 'Total cadastrados',
      icon: Users,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Professores',
      value: stats?.totalTeachers ?? 0,
      icon: GraduationCap,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      title: 'Cursos Ativos',
      value: stats?.totalCourses ?? 0,
      icon: Music,
      color: 'text-accent',
      bgColor: 'bg-accent/10',
    },
    {
      title: 'Salas',
      value: stats?.totalRooms ?? 0,
      icon: DoorOpen,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
    },
    {
      title: 'Matrículas Ativas',
      value: stats?.activeEnrollments ?? 0,
      icon: Calendar,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      title: 'Vencendo em 7 dias',
      value: stats?.expiringEnrollments ?? 0,
      description: 'Matrículas',
      icon: AlertCircle,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground md:text-3xl">Dashboard</h1>
        <p className="text-muted-foreground">Visão geral da Live House</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => (
          <Card key={card.title} className="transition-shadow hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <div className={`rounded-lg p-2 ${card.bgColor}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{card.value}</div>
                  {card.description && card.total !== undefined && (
                    <p className="text-xs text-muted-foreground">
                      {card.description}: {card.total}
                    </p>
                  )}
                  {card.description && card.total === undefined && (
                    <p className="text-xs text-muted-foreground">{card.description}</p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Bem-vindo ao Live House ERP</CardTitle>
            <CardDescription>
              Sistema de gestão completo para sua escola de música
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              Gerencie alunos, professores, cursos e agendamentos em um só lugar.
              Use o menu lateral para navegar entre os módulos.
            </p>
            <ul className="list-inside list-disc space-y-1">
              <li>Cadastre e gerencie alunos</li>
              <li>Organize professores e suas especialidades</li>
              <li>Crie cursos e matricule alunos</li>
              <li>Agende aulas nas 5 salas disponíveis</li>
              <li>Controle financeiro e relatórios</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Próximos Passos</CardTitle>
            <CardDescription>Comece a configurar sua escola</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                1
              </div>
              <div>
                <p className="font-medium">Cadastre os professores</p>
                <p className="text-muted-foreground">Adicione a equipe docente</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                2
              </div>
              <div>
                <p className="font-medium">Crie os cursos</p>
                <p className="text-muted-foreground">Configure os cursos oferecidos</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                3
              </div>
              <div>
                <p className="font-medium">Cadastre os alunos</p>
                <p className="text-muted-foreground">Adicione os alunos e matrículas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}