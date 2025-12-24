import { useState } from 'react';
import { FileText, Download, BarChart3, PieChart, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function Reports() {
  const reportTypes = [
    {
      title: 'Relatório de Alunos',
      description: 'Lista completa de alunos matriculados',
      icon: FileText,
    },
    {
      title: 'Relatório Financeiro',
      description: 'Receitas, despesas e balanço mensal',
      icon: BarChart3,
    },
    {
      title: 'Relatório de Cursos',
      description: 'Estatísticas de cursos e matrículas',
      icon: PieChart,
    },
    {
      title: 'Relatório de Frequência',
      description: 'Presença e ausências dos alunos',
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Relatórios</h1>
        <p className="text-muted-foreground">Gere e visualize relatórios do sistema</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {reportTypes.map((report) => (
          <Card key={report.title}>
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-primary/10 p-2">
                  <report.icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">{report.title}</CardTitle>
                  <CardDescription>{report.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1">
                  <FileText className="mr-2 h-4 w-4" />
                  Visualizar
                </Button>
                <Button variant="outline">
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Relatórios Personalizados</CardTitle>
          <CardDescription>Crie relatórios customizados com filtros específicos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-dashed">
            <div className="text-center">
              <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">Relatório Personalizado</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Selecione os dados e período para gerar um relatório customizado
              </p>
              <Button className="mt-4">
                Criar Relatório
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
