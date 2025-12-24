import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Pencil, Trash2, Loader2 } from 'lucide-react';
import type { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

type Course = Tables<'courses'>;
type CourseInsert = TablesInsert<'courses'>;
type CourseUpdate = TablesUpdate<'courses'>;
type Teacher = Tables<'teachers'>;
type Room = Tables<'rooms'>;

export default function Courses() {
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');
  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: courses, isLoading } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .order('name');
      if (error) throw error;
      return data as Course[];
    },
  });

  const { data: teachers } = useQuery({
    queryKey: ['teachers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('teachers')
        .select('*')
        .eq('active', true)
        .order('full_name');
      if (error) throw error;
      return data as Teacher[];
    },
  });

  const { data: rooms } = useQuery({
    queryKey: ['rooms'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('active', true)
        .order('name');
      if (error) throw error;
      return data as Room[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (course: CourseInsert) => {
      const { error } = await supabase.from('courses').insert(course);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setIsDialogOpen(false);
      resetForm();
      toast({ title: 'Curso cadastrado com sucesso!' });
    },
    onError: (error) => {
      toast({ title: 'Erro ao cadastrar curso', description: error.message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: CourseUpdate & { id: string }) => {
      const { error } = await supabase.from('courses').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setIsDialogOpen(false);
      setEditingCourse(null);
      resetForm();
      toast({ title: 'Curso atualizado com sucesso!' });
    },
    onError: (error) => {
      toast({ title: 'Erro ao atualizar curso', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('courses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      toast({ title: 'Curso removido com sucesso!' });
    },
    onError: (error) => {
      toast({ title: 'Erro ao remover curso', description: error.message, variant: 'destructive' });
    },
  });

  const filteredCourses = courses?.filter(course =>
    course.name.toLowerCase().includes(search.toLowerCase()) ||
    course.description?.toLowerCase().includes(search.toLowerCase())
  );

  const resetForm = () => {
    setSelectedTeacher('');
    setSelectedRoom('');
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const courseData = {
      name: formData.get('name') as string,
      description: formData.get('description') as string || null,
      duration_months: parseInt(formData.get('duration_months') as string) || 1,
      max_students: parseInt(formData.get('max_students') as string) || 10,
      prerequisites: formData.get('prerequisites') as string || null,
      teacher_id: selectedTeacher || null,
      room_id: selectedRoom || null,
      active: formData.get('active') === 'on',
    };

    if (editingCourse) {
      updateMutation.mutate({ id: editingCourse.id, ...courseData });
    } else {
      createMutation.mutate(courseData);
    }
  };

  const openEditDialog = (course: Course) => {
    setEditingCourse(course);
    setSelectedTeacher(course.teacher_id || '');
    setSelectedRoom(course.room_id || '');
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingCourse(null);
    resetForm();
  };

  const getTeacherName = (teacherId: string | null) => {
    if (!teacherId) return '-';
    return teachers?.find(t => t.id === teacherId)?.full_name || '-';
  };

  const getRoomName = (roomId: string | null) => {
    if (!roomId) return '-';
    return rooms?.find(r => r.id === roomId)?.name || '-';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Cursos</h1>
          <p className="text-muted-foreground">Gerencie os cursos da escola</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setIsDialogOpen(true); }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Novo Curso
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingCourse ? 'Editar Curso' : 'Novo Curso'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="name">Nome do Curso *</Label>
                  <Input id="name" name="name" required defaultValue={editingCourse?.name} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea id="description" name="description" defaultValue={editingCourse?.description || ''} />
                </div>
                <div>
                  <Label htmlFor="duration_months">Duração (meses)</Label>
                  <Input id="duration_months" name="duration_months" type="number" min="1" defaultValue={editingCourse?.duration_months || 1} />
                </div>
                <div>
                  <Label htmlFor="max_students">Máximo de Alunos</Label>
                  <Input id="max_students" name="max_students" type="number" min="1" defaultValue={editingCourse?.max_students || 10} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="prerequisites">Pré-requisitos</Label>
                  <Textarea id="prerequisites" name="prerequisites" defaultValue={editingCourse?.prerequisites || ''} />
                </div>
                <div>
                  <Label>Professor</Label>
                  <Select value={selectedTeacher || "none"} onValueChange={(val) => setSelectedTeacher(val === "none" ? "" : val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {teachers?.map((teacher) => (
                        <SelectItem key={teacher.id} value={teacher.id}>
                          {teacher.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Sala</Label>
                  <Select value={selectedRoom || "none"} onValueChange={(val) => setSelectedRoom(val === "none" ? "" : val)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhuma</SelectItem>
                      {rooms?.map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          {room.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="active" name="active" defaultChecked={editingCourse?.active ?? true} />
                  <Label htmlFor="active">Ativo</Label>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={closeDialog}>Cancelar</Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {editingCourse ? 'Salvar' : 'Cadastrar'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome ou descrição..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead className="hidden md:table-cell">Professor</TableHead>
                <TableHead className="hidden sm:table-cell">Sala</TableHead>
                <TableHead className="hidden lg:table-cell">Duração</TableHead>
                <TableHead className="hidden lg:table-cell">Vagas</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCourses?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Nenhum curso encontrado
                  </TableCell>
                </TableRow>
              ) : (
                filteredCourses?.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell className="font-medium">{course.name}</TableCell>
                    <TableCell className="hidden md:table-cell">{getTeacherName(course.teacher_id)}</TableCell>
                    <TableCell className="hidden sm:table-cell">{getRoomName(course.room_id)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{course.duration_months} {course.duration_months === 1 ? 'mês' : 'meses'}</TableCell>
                    <TableCell className="hidden lg:table-cell">{course.max_students}</TableCell>
                    <TableCell>
                      <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${course.active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                        {course.active ? 'Ativo' : 'Inativo'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEditDialog(course)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (confirm('Tem certeza que deseja remover este curso?')) {
                              deleteMutation.mutate(course.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
