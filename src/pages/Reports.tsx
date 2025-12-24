import { useState, useEffect } from 'react';
import { FileText, Download, BarChart3, PieChart, TrendingUp, Users, GraduationCap, DollarSign } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Student {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  active: boolean;
  created_at: string;
}

interface Teacher {
  id: string;
  full_name: string;
  email: string | null;
  specialties: string[] | null;
  active: boolean;
}

interface Course {
  id: string;
  name: string;
  active: boolean;
  max_students: number;
}

interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  category: string | null;
  payment_date: string;
  status: string;
}

interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  status: string;
  start_date: string;
  students?: { full_name: string };
  courses?: { name: string };
}

export default function Reports() {
  const [loading, setLoading] = useState(false);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [currentReport, setCurrentReport] = useState<string>('');
  const [reportData, setReportData] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeStudents: 0,
    totalTeachers: 0,
    totalCourses: 0,
    totalEnrollments: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [studentsRes, teachersRes, coursesRes, enrollmentsRes, transactionsRes] = await Promise.all([
        supabase.from('students').select('id, active'),
        supabase.from('teachers').select('id').eq('active', true),
        supabase.from('courses').select('id').eq('active', true),
        supabase.from('enrollments').select('id').eq('status', 'active'),
        supabase.from('transactions').select('type, amount, status, payment_date'),
      ]);

      const currentMonth = new Date().getMonth();
      const currentYear = new Date().getFullYear();

      const monthlyTransactions = (transactionsRes.data || []).filter((t) => {
        const date = new Date(t.payment_date);
        return date.getMonth() === currentMonth && date.getFullYear() === currentYear && t.status === 'paid';
      });

      setStats({
        totalStudents: studentsRes.data?.length || 0,
        activeStudents: studentsRes.data?.filter((s) => s.active).length || 0,
        totalTeachers: teachersRes.data?.length || 0,
        totalCourses: coursesRes.data?.length || 0,
        totalEnrollments: enrollmentsRes.data?.length || 0,
        monthlyIncome: monthlyTransactions
          .filter((t) => t.type === 'income')
          .reduce((sum, t) => sum + Number(t.amount), 0),
        monthlyExpenses: monthlyTransactions
          .filter((t) => t.type === 'expense')
          .reduce((sum, t) => sum + Number(t.amount), 0),
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const openReport = async (reportType: string) => {
    setCurrentReport(reportType);
    setReportDialogOpen(true);
    setLoading(true);

    try {
      let data: any[] = [];

      switch (reportType) {
        case 'students':
          const studentsRes = await supabase
            .from('students')
            .select('*')
            .order('full_name');
          data = studentsRes.data || [];
          break;

        case 'teachers':
          const teachersRes = await supabase
            .from('teachers')
            .select('*')
            .order('full_name');
          data = teachersRes.data || [];
          break;

        case 'courses':
          const coursesRes = await supabase
            .from('courses')
            .select('*, teachers(full_name)')
            .order('name');
          data = coursesRes.data || [];
          break;

        case 'financial':
          const transactionsRes = await supabase
            .from('transactions')
            .select('*')
            .order('payment_date', { ascending: false })
            .limit(100);
          data = transactionsRes.data || [];
          break;

        case 'enrollments':
          const enrollmentsRes = await supabase
            .from('enrollments')
            .select('*, students(full_name), courses(name)')
            .order('created_at', { ascending: false });
          data = enrollmentsRes.data || [];
          break;
      }

      setReportData(data);
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const downloadCSV = () => {
    if (reportData.length === 0) return;

    const headers = Object.keys(reportData[0]).filter(key => !key.includes('id') && typeof reportData[0][key] !== 'object');
    const csvContent = [
      headers.join(','),
      ...reportData.map(row => 
        headers.map(header => {
          const value = row[header];
          if (value === null || value === undefined) return '';
          if (typeof value === 'string' && value.includes(',')) return `"${value}"`;
          return value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `relatorio_${currentReport}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    
    toast({ title: 'Sucesso', description: 'Relatório exportado com sucesso!' });
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const reportTypes = [
    {
      id: 'students',
      title: 'Relatório de Alunos',
      description: 'Lista completa de alunos matriculados',
      icon: Users,
      stat: `${stats.activeStudents} ativos de ${stats.totalStudents}`,
    },
    {
      id: 'teachers',
      title: 'Relatório de Professores',
      description: 'Lista de professores e especialidades',
      icon: GraduationCap,
      stat: `${stats.totalTeachers} professores`,
    },
    {
      id: 'courses',
      title: 'Relatório de Cursos',
      description: 'Estatísticas de cursos e capacidade',
      icon: PieChart,
      stat: `${stats.totalCourses} cursos ativos`,
    },
    {
      id: 'enrollments',
      title: 'Relatório de Matrículas',
      description: 'Matrículas ativas e histórico',
      icon: FileText,
      stat: `${stats.totalEnrollments} matrículas ativas`,
    },
    {
      id: 'financial',
      title: 'Relatório Financeiro',
      description: 'Receitas, despesas e balanço mensal',
      icon: DollarSign,
      stat: `Saldo: ${formatCurrency(stats.monthlyIncome - stats.monthlyExpenses)}`,
    },
  ];

  const renderReportTable = () => {
    if (loading) {
      return (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      );
    }

    if (reportData.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          Nenhum dado encontrado
        </div>
      );
    }

    switch (currentReport) {
      case 'students':
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telefone</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Cadastro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.map((student: Student) => (
                <TableRow key={student.id}>
                  <TableCell className="font-medium">{student.full_name}</TableCell>
                  <TableCell>{student.email || '-'}</TableCell>
                  <TableCell>{student.phone || '-'}</TableCell>
                  <TableCell>{student.active ? 'Ativo' : 'Inativo'}</TableCell>
                  <TableCell>{format(new Date(student.created_at), 'dd/MM/yyyy', { locale: ptBR })}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      case 'teachers':
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Especialidades</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.map((teacher: Teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell className="font-medium">{teacher.full_name}</TableCell>
                  <TableCell>{teacher.email || '-'}</TableCell>
                  <TableCell>{teacher.specialties?.join(', ') || '-'}</TableCell>
                  <TableCell>{teacher.active ? 'Ativo' : 'Inativo'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      case 'courses':
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Curso</TableHead>
                <TableHead>Professor</TableHead>
                <TableHead>Vagas</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.map((course: any) => (
                <TableRow key={course.id}>
                  <TableCell className="font-medium">{course.name}</TableCell>
                  <TableCell>{course.teachers?.full_name || '-'}</TableCell>
                  <TableCell>{course.max_students}</TableCell>
                  <TableCell>{course.active ? 'Ativo' : 'Inativo'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      case 'enrollments':
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Aluno</TableHead>
                <TableHead>Curso</TableHead>
                <TableHead>Início</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.map((enrollment: Enrollment) => (
                <TableRow key={enrollment.id}>
                  <TableCell className="font-medium">{enrollment.students?.full_name || '-'}</TableCell>
                  <TableCell>{enrollment.courses?.name || '-'}</TableCell>
                  <TableCell>{format(new Date(enrollment.start_date), 'dd/MM/yyyy', { locale: ptBR })}</TableCell>
                  <TableCell>{enrollment.status === 'active' ? 'Ativa' : enrollment.status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      case 'financial':
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportData.map((transaction: Transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>{format(new Date(transaction.payment_date), 'dd/MM/yyyy', { locale: ptBR })}</TableCell>
                  <TableCell className="font-medium">{transaction.description}</TableCell>
                  <TableCell>{transaction.category || '-'}</TableCell>
                  <TableCell>{transaction.type === 'income' ? 'Receita' : 'Despesa'}</TableCell>
                  <TableCell className={transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}>
                    {formatCurrency(Number(transaction.amount))}
                  </TableCell>
                  <TableCell>{transaction.status === 'paid' ? 'Pago' : transaction.status}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      default:
        return null;
    }
  };

  const getReportTitle = () => {
    return reportTypes.find((r) => r.id === currentReport)?.title || 'Relatório';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Relatórios</h1>
        <p className="text-muted-foreground">Gere e visualize relatórios do sistema</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {reportTypes.map((report) => (
          <Card key={report.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-primary/10 p-2">
                  <report.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg">{report.title}</CardTitle>
                  <CardDescription>{report.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">{report.stat}</p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => openReport(report.id)}>
                  <FileText className="mr-2 h-4 w-4" />
                  Visualizar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resumo Geral</CardTitle>
          <CardDescription>Visão geral dos dados do sistema</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium">Alunos Ativos</span>
              </div>
              <p className="mt-2 text-2xl font-bold">{stats.activeStudents}</p>
            </div>
            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium">Professores</span>
              </div>
              <p className="mt-2 text-2xl font-bold">{stats.totalTeachers}</p>
            </div>
            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium">Receita Mensal</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-green-600">{formatCurrency(stats.monthlyIncome)}</p>
            </div>
            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-red-600" />
                <span className="text-sm font-medium">Despesas Mensais</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-red-600">{formatCurrency(stats.monthlyExpenses)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{getReportTitle()}</DialogTitle>
            <DialogDescription>
              Gerado em {format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            {renderReportTable()}
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
              Fechar
            </Button>
            <Button onClick={downloadCSV} disabled={reportData.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Exportar CSV
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
