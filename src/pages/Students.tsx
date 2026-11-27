import { useState } from 'react';
import { useStudents } from '@/hooks/useStudents';
import { CLASS_GROUPS, Student } from '@/lib/student-data';
import { ClassSection } from '@/components/students/ClassSection';
import { GoalsPanel } from '@/components/students/GoalsPanel';
import { StudentModal } from '@/components/students/StudentModal';
import { StudentSearch } from '@/components/students/StudentSearch';
import { Button } from '@/components/ui/button';
import { Download, Upload } from 'lucide-react';

export default function Students() {
  const { students, exportData, importData } = useStudents();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [search, setSearch] = useState('');

  const filtered = search
    ? students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()))
    : students;

  const handleExportBackup = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'era-alunos-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = async () => {
          await importData(reader.result as string);
        };
        reader.onerror = () => {
          console.error('Falha ao ler o arquivo de backup.');
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  // Build sections: non-subgroup classes + subgroup classes
  const sections: { classGroupId: string; subGroup?: string; key: string }[] = [];
  CLASS_GROUPS.forEach(cg => {
    if (cg.subGroups) {
      cg.subGroups.forEach(sg => sections.push({ classGroupId: cg.id, subGroup: sg.id, key: `${cg.id}-${sg.id}` }));
    } else {
      sections.push({ classGroupId: cg.id, key: cg.id });
    }
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <StudentSearch onSearch={setSearch} />
        </div>
        <Button variant="outline" size="sm" onClick={handleExportBackup}>
          <Download className="h-3.5 w-3.5 mr-1" />Backup
        </Button>
        <Button variant="outline" size="sm" onClick={handleImportBackup}>
          <Upload className="h-3.5 w-3.5 mr-1" />Restaurar
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Class sections */}
        <div className="lg:col-span-2 space-y-4">
          {sections.map(sec => {
            const sectionStudents = filtered.filter(s =>
              s.classGroupId === sec.classGroupId &&
              (!sec.subGroup || s.subGroup === sec.subGroup)
            );
            return (
              <ClassSection
                key={sec.key}
                classGroupId={sec.classGroupId}
                subGroup={sec.subGroup}
                students={sectionStudents}
                onViewStudent={setSelectedStudent}
              />
            );
          })}
        </div>

        {/* Right: Goals panel */}
        <div>
          <GoalsPanel />
        </div>
      </div>

      <StudentModal
        student={selectedStudent}
        open={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
      />
    </div>
  );
}
