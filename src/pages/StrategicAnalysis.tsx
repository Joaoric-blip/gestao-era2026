import { useState, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  AlertCircle, 
  CheckCircle2, 
  Lightbulb,
  ArrowRight,
  PieChart,
  BarChart3,
  Calendar,
  Users,
  Download,
  FileText,
  Star,
  Award,
  Zap,
  TrendingUp as TrendingUpIcon,
  BookOpen
} from 'lucide-react';
import { useFinancial } from '@/hooks/useFinancial';
import { useStudents } from '@/hooks/useStudents';
import { MONTH_FULL, formatCurrency } from '@/lib/financial-data';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const StrategicAnalysis = () => {
  const { data: financialData } = useFinancial();
  const { students } = useStudents();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [progress, setProgress] = useState(0);
  const reportRef = useRef<HTMLDivElement>(null);

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;

    toast.loading("Gerando PDF da análise...");
    
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Relatorio_Estrategico_Consultor_${analysisResult.month}_2026.pdf`);
      
      toast.dismiss();
      toast.success("PDF baixado com sucesso!");
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      toast.dismiss();
      toast.error("Erro ao gerar o PDF. Tente novamente.");
    }
  };

  const handleAnalyze = () => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setProgress(0);

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 150);

    setTimeout(() => {
      const currentMonthIndex = new Date().getMonth();
      const currentMonthData = financialData.cashFlow[currentMonthIndex] || financialData.cashFlow[1]; 
      
      const revenue = currentMonthData.faturamento;
      const expenses = currentMonthData.despesasFixas + currentMonthData.despesasVariaveis;
      const profit = revenue - expenses;
      const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
      
      const activeStudents = students.filter(s => s.active).length;
      const totalStudents = students.length;
      const retentionRate = totalStudents > 0 ? (activeStudents / totalStudents) * 100 : 0;

      const results = {
        month: MONTH_FULL[currentMonthIndex] || MONTH_FULL[1],
        status: margin > 20 && retentionRate > 90 ? 'Excelente' : (margin > 10 || retentionRate > 80) ? 'Bom' : 'Requer Atenção',
        score: Math.min(Math.max(Math.round((margin * 1.5) + (retentionRate * 0.5)), 0), 100),
        strengths: [
          revenue > 0 ? 'Dinheiro entrando: Identificamos que a escola está recebendo pagamentos.' : 'A escola está começando suas atividades agora.',
          retentionRate > 90 ? 'Alunos fiéis: Quase todos os seus alunos continuam matriculados (mais de 90%).' : 'A quantidade de alunos está estável.',
          financialData.canteen[currentMonthIndex]?.entradas > 0 ? 'Renda extra: A cantina está ajudando a trazer mais dinheiro para a escola.' : 'O controle do dinheiro está bem centralizado.'
        ],
        weaknesses: [
          margin < 15 ? 'Sobras de dinheiro: O que sobra no final do mês está abaixo do recomendado (tente fazer sobrar mais de 20%).' : 'O dinheiro vem de poucos lugares diferentes.',
          expenses > revenue ? 'Alerta: As contas para pagar estão maiores do que o dinheiro que está entrando.' : 'A escola depende muito apenas das mensalidades para pagar todas as contas.',
          totalStudents < 10 ? 'Poucos alunos: Você tem poucos alunos para pagar as contas fixas da escola.' : 'Dica: É possível organizar melhor os alunos nas salas para economizar.'
        ],
        recommendations: [
          'Revisar contratos com quem presta serviço para a escola para tentar diminuir gastos.',
          retentionRate < 85 ? 'Fazer uma pesquisa com os pais para entender se estão satisfeitos com a escola.' : 'Criar um prêmio para pais que indicarem novos alunos.',
          'Ajustar o salário dos donos (Pró-labore) para garantir que sempre tenha dinheiro no caixa da escola.'
        ],
        nextSteps: [
          'Conferir tudo o que foi vendido e gasto na cantina na próxima semana.',
          'Traçar um plano para conseguir 10% mais alunos nos próximos 3 meses.',
          'Conversar com os professores para ouvir sugestões de melhorias.'
        ],
        consultantInsights: {
          summary: "Analisando como sua escola está funcionando, percebemos que ela tem uma base firme, mas ainda pode melhorar o quanto sobra de dinheiro no final do mês e buscar outras formas de ganhar dinheiro além das mensalidades. Como seu consultor, meu objetivo é ajudar você a ter uma escola que dê lucro e dure muitos anos.",
          detailedAdvice: [
            {
              title: "Economizar e Fazer Sobrar Mais Dinheiro",
              content: "Você pode fazer sobrar até 12% mais dinheiro se olhar com cuidado os contratos de serviços e os produtos da cantina. Uma dica é comprar alimentos e materiais apenas quando for realmente usar, evitando que as coisas estraguem ou fiquem paradas no estoque."
            },
            {
              title: "Manter os Alunos na Escola",
              content: "Manter um aluno atual é muito mais barato do que conseguir um novo. Se você perguntar de tempos em tempos o que os pais estão achando, poderá resolver problemas antes que eles decidam tirar o filho da escola. O ideal é que quase nenhum aluno saia durante o ano."
            },
            {
              title: "Ganhar Dinheiro de Outras Formas",
              content: "Depender só das mensalidades é arriscado. Tente fortalecer outras formas de ganho, como cursos extras à tarde, eventos ou venda de uniformes e materiais, para que isso represente uma parte boa do que a escola recebe."
            }
          ],
          conclusion: "Sua escola está em um momento importante de decisão. Com essas mudanças simples, esperamos que a saúde financeira da sua escola melhore muito nos próximos 3 meses. Vamos focar em colocar essas ideias em prática com disciplina."
        }
      };

      setAnalysisResult(results);
      setIsAnalyzing(false);
      toast.success("Análise estratégica concluída!");
    }, 2000);
  };

  return (
    <div className="container mx-auto p-4 md:p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="h-8 w-8 text-primary" />
            Análise Estratégica (Plano para Crescer)
          </h1>
          <p className="text-muted-foreground mt-1">
            Usamos as informações da sua escola para dar dicas de como ela pode crescer.
          </p>
        </div>
        
        {!analysisResult && !isAnalyzing && (
          <Button onClick={handleAnalyze} size="lg" className="gap-2 shadow-lg hover:shadow-xl transition-all">
            <PieChart className="h-5 w-5" />
            Analisar Agora
          </Button>
        )}
      </div>

      {isAnalyzing && (
        <div className="flex flex-col items-center justify-center py-20 space-y-6 bg-accent/50 rounded-2xl border border-dashed border-primary/30">
          <div className="relative h-24 w-24">
            <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-pulse"></div>
            <div className="absolute inset-0 rounded-full border-t-4 border-primary animate-spin"></div>
            <BarChart3 className="absolute inset-0 m-auto h-10 w-10 text-primary animate-bounce" />
          </div>
          <div className="text-center space-y-2">
            <h3 className="text-xl font-semibold">Analisando a situação de {students.length} alunos...</h3>
            <p className="text-muted-foreground max-w-xs mx-auto">
              Estamos vendo o dinheiro que entra e sai, quem ainda não pagou e como a escola está funcionando.
            </p>
          </div>
          <div className="w-full max-w-md px-6">
            <Progress value={progress} className="h-2" />
          </div>
        </div>
      )}

      {analysisResult && (
        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-700">
          
          <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent shadow-md overflow-hidden">
            <CardContent className="p-0">
              <div className="flex flex-col md:flex-row items-stretch">
                <div className="p-8 flex-1 border-b md:border-b-0 md:border-r border-primary/10">
                  <div className="flex items-center gap-3 mb-4">
                    <Badge variant={analysisResult.status === 'Excelente' ? 'default' : 'secondary'} className="px-3 py-1 font-semibold uppercase tracking-wider">
                      Resumo de {analysisResult.month}
                    </Badge>
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <Calendar className="h-4 w-4" /> 2026
                    </span>
                  </div>
                  <h2 className="text-4xl font-extrabold mb-3 flex items-center gap-3">
                    Situação: <span className={analysisResult.status === 'Requer Atenção' ? 'text-destructive' : 'text-primary'}>
                      {analysisResult.status}
                    </span>
                  </h2>
                  <p className="text-xl text-muted-foreground">
                    A nota de saúde da sua escola hoje é <span className="font-bold text-foreground bg-primary/10 px-2 py-0.5 rounded">{analysisResult.score}/100</span>.
                  </p>
                </div>
                
                <div className="p-8 bg-accent/30 flex flex-col justify-center gap-4 w-full md:w-auto min-w-[320px]">
                  <Button variant="default" onClick={handleDownloadPDF} className="gap-2 w-full shadow-md bg-primary hover:bg-primary/90" size="lg">
                    <FileText className="h-5 w-5" />
                    Relatório do Consultor (PDF)
                  </Button>
                  <Button variant="outline" onClick={handleAnalyze} className="gap-2 w-full bg-background" size="lg">
                    Recalcular Diagnóstico
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div ref={reportRef} className="p-4 bg-background rounded-xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-8 w-1 bg-primary rounded-full"></div>
                  <h3 className="text-xl font-bold">Como as coisas estão agora</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                  <Card className="border-green-200 dark:border-green-900/30 bg-green-50/30 dark:bg-green-900/10 shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-md font-bold text-green-700 dark:text-green-400 flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5" /> O que está indo bem
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-3">
                        {analysisResult.strengths.map((item: string, i: number) => (
                          <li key={i} className="flex gap-3 text-sm leading-relaxed">
                            <ArrowRight className="h-4 w-4 mt-0.5 text-green-500 shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card className="border-destructive/20 bg-destructive/5 shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-md font-bold text-destructive flex items-center gap-2">
                        <AlertCircle className="h-5 w-5" /> O que precisa de cuidado
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-3">
                        {analysisResult.weaknesses.map((item: string, i: number) => (
                          <li key={i} className="flex gap-3 text-sm leading-relaxed">
                            <ArrowRight className="h-4 w-4 mt-0.5 text-destructive shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                <Card className="shadow-sm border-primary/10">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-md font-bold flex items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-primary" />
                      Números importantes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-2">
                    <div className="flex justify-between items-center">
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground uppercase font-semibold">Dinheiro que entrou este mês</p>
                        <p className="text-xl font-bold">{formatCurrency(financialData.cashFlow[new Date().getMonth()]?.faturamento || 0)}</p>
                      </div>
                      <div className="text-right space-y-1">
                        <p className="text-xs text-muted-foreground uppercase font-semibold">Alunos estudando hoje</p>
                        <div className="flex items-center gap-1 font-bold text-xl justify-end">
                          <Users className="h-4 w-4 text-primary" />
                          {students.filter(s => s.active).length}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground font-medium">O que sobra de lucro no final</span>
                        <span className="font-bold">
                          {(financialData.cashFlow[new Date().getMonth()]?.faturamento || 1) > 0 
                            ? Math.round(((financialData.cashFlow[new Date().getMonth()]?.faturamento || 0) - (financialData.cashFlow[new Date().getMonth()]?.despesasFixas || 0)) / (financialData.cashFlow[new Date().getMonth()]?.faturamento || 1) * 100) 
                            : 0}%
                        </span>
                      </div>
                      <Progress 
                        value={(financialData.cashFlow[new Date().getMonth()]?.faturamento || 1) > 0 
                          ? ((financialData.cashFlow[new Date().getMonth()]?.faturamento || 0) - (financialData.cashFlow[new Date().getMonth()]?.despesasFixas || 0)) / (financialData.cashFlow[new Date().getMonth()]?.faturamento || 1) * 100 
                          : 0} 
                        className="h-2" 
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-8 w-1 bg-blue-500 rounded-full"></div>
                  <h3 className="text-xl font-bold">Plano de Ação (O que fazer)</h3>
                </div>

                <Card className="border-blue-200 dark:border-blue-900/30 bg-blue-50/30 dark:bg-blue-900/10 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-md font-bold text-blue-700 dark:text-blue-400 flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" /> Dicas para crescer
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {analysisResult.recommendations.map((item: string, i: number) => (
                        <li key={i} className="flex gap-3 text-sm leading-relaxed">
                          <Lightbulb className="h-4 w-4 mt-0.5 text-blue-500 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                <Card className="border-primary/20 shadow-sm overflow-hidden">
                  <CardHeader className="pb-2 bg-primary/5 border-b border-primary/10">
                    <CardTitle className="text-md font-bold text-primary flex items-center gap-2">
                      <Target className="h-5 w-5" /> O que fazer agora
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 p-4">
                    {analysisResult.nextSteps.map((item: string, i: number) => (
                      <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-accent/40 border border-primary/5 hover:border-primary/20 transition-all hover:bg-accent/60">
                        <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground text-sm flex items-center justify-center font-bold shrink-0">
                          {i + 1}
                        </div>
                        <span className="text-sm font-semibold">{item}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <div className="p-6 rounded-2xl bg-gradient-to-br from-primary/10 to-blue-500/10 border border-primary/20 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Lightbulb className="h-16 w-16" />
                  </div>
                  <h4 className="text-md font-bold mb-3 flex items-center gap-2 text-primary">
                    <Lightbulb className="h-5 w-5" /> Dica do seu Consultor
                  </h4>
                  <p className="text-sm text-muted-foreground italic leading-relaxed relative z-10 font-medium">
                    "Sua escola está funcionando bem no dia a dia. Agora, o foco deve ser oferecer novos serviços e economizar onde for possível para ter dinheiro para investir no futuro."
                  </p>
                </div>
              </div>
            </div>

            {/* Nova Seção: Relatório Profissional do Consultor */}
            <div className="mt-12 pt-12 border-t-2 border-primary/10">
              <div className="flex flex-col items-center mb-8 text-center">
                <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                  <Star className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-3xl font-extrabold text-foreground tracking-tight">Opinião do seu Consultor Estratégico</h3>
                <p className="text-muted-foreground max-w-2xl mt-2">
                  Uma análise detalhada sobre a saúde da sua escola, com foco em crescimento e funcionamento ainda melhor.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="md:col-span-2 space-y-6">
                  <div className="bg-white dark:bg-slate-900 border border-primary/20 rounded-2xl p-8 shadow-sm">
                    <h4 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <Zap className="h-5 w-5 text-yellow-500" /> Resumo de tudo
                    </h4>
                    <p className="text-muted-foreground leading-relaxed">
                      {analysisResult.consultantInsights.summary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {analysisResult.consultantInsights.detailedAdvice.map((advice: any, idx: number) => (
                      <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 hover:border-primary/30 transition-all group">
                        <div className="flex justify-between items-start mb-3">
                          <h5 className="font-bold text-lg group-hover:text-primary transition-colors">{advice.title}</h5>
                          <Badge variant="outline" className="text-primary border-primary/20">Prioridade</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {advice.content}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-primary text-primary-foreground rounded-2xl p-8 shadow-lg h-full">
                    <Award className="h-10 w-10 mb-6 opacity-80" />
                    <h4 className="text-xl font-bold mb-4">Meta para o Próximo Período</h4>
                    <div className="space-y-4 mb-8">
                      <div className="flex justify-between items-center text-sm border-b border-primary-foreground/20 pb-2">
                        <span>Nota de hoje</span>
                        <span className="font-bold">{analysisResult.score}/100</span>
                      </div>
                      <div className="flex justify-between items-center text-sm border-b border-primary-foreground/20 pb-2">
                        <span>Nota que queremos atingir</span>
                        <span className="font-bold text-lg text-yellow-300">{(analysisResult.score + 15 > 100) ? 100 : analysisResult.score + 15}/100</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span>Quanto esperamos crescer</span>
                        <span className="font-bold">+15%</span>
                      </div>
                    </div>
                    <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                      <p className="text-xs italic leading-relaxed">
                        "O sucesso escolar é o equilíbrio entre o bom ensino e as contas em dia."
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-primary/5 rounded-2xl p-8 border border-dashed border-primary/30">
                <h4 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" /> Conclusão e o que fazer a seguir
                </h4>
                <p className="text-muted-foreground mb-6 leading-relaxed italic">
                  "{analysisResult.consultantInsights.conclusion}"
                </p>
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="h-3 w-3" /> Manter os alunos
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="h-3 w-3" /> Fazer sobrar mais dinheiro
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="h-3 w-3" /> Organizar a cantina
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StrategicAnalysis;