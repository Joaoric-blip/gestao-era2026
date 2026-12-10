import { useState } from 'react';
import { useStudents } from '@/hooks/useStudents';
import { CLASS_GROUPS, formatPhone } from '@/lib/student-data';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';

interface Props {
  classGroupId: string;
  defaultSubGroup?: string;
}

export function StudentForm({ classGroupId, defaultSubGroup }: Props) {
  const { addStudent } = useStudents();
  const [name, setName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [subGroup, setSubGroup] = useState(defaultSubGroup || '');

  const cg = CLASS_GROUPS.find(c => c.id === classGroupId);
  const hasSubGroups = cg?.subGroups && cg.subGroups.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const success = await addStudent({
      name: name.trim(),
      classGroupId,
       subGroup: hasSubGroups ? subGroup : undefined,
       monthsPaid: 0,
       birthDate: '',
      enrollmentDate: new Date().toISOString().split('T')[0],
      observations: '',
      active: true,
      guardian: { name: guardianName.trim(), whatsapp, address: '' },
    });
    if (success) {
      setName('');
      setGuardianName('');
      setWhatsapp('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:gap-2">
      <Input
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Nome do aluno"
        className="w-full text-sm md:h-8 md:flex-1"
        required
      />

      <Input
        value={guardianName}
        onChange={e => setGuardianName(e.target.value)}
        placeholder="Responsável"
        className="w-full text-sm md:h-8 md:flex-1"
      />

      <Input
        value={whatsapp}
        onChange={e => setWhatsapp(formatPhone(e.target.value))}
        placeholder="(21) 99999-9999"
        className="w-full text-sm md:h-8 md:max-w-[12rem]"
      />

      {hasSubGroups && (
        <Select value={subGroup} onValueChange={setSubGroup}>
          <SelectTrigger className="w-full text-sm md:h-8 md:max-w-[9rem]">
            <SelectValue placeholder="Turma" />
          </SelectTrigger>
          <SelectContent>
            {cg!.subGroups!.map(sg => (
              <SelectItem key={sg.id} value={sg.id}>{sg.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Button type="submit" size="sm" className="w-full md:h-8 md:w-auto">
        <Plus className="mr-1 h-3.5 w-3.5" />Adicionar
      </Button>
    </form>
  );
}
