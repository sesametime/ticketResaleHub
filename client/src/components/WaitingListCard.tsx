import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SellQueueEntry, BuyQueueEntry } from "@/types";

interface WaitingListCardProps {
  queue: SellQueueEntry | BuyQueueEntry;
  type: 'sell' | 'buy';
  onLeave: () => void;
}

export default function WaitingListCard({ queue, type, onLeave }: WaitingListCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const leaveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('DELETE', `/api/${type}-queue/${queue.eventId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/queues'] });
      toast({
        title: "Lista abandonada",
        description: "Has salido de la lista de espera exitosamente.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "No se pudo salir de la lista de espera.",
        variant: "destructive",
      });
    },
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-gray-900">{queue.event.title}</h4>
        <Badge variant="outline" className="bg-green-100 text-green-800">
          Posición #{queue.position}
        </Badge>
      </div>
      
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="text-gray-600">Entradas:</span>
          <span className="font-medium ml-2">{queue.ticketCount}</span>
        </div>
        <div>
          <span className="text-gray-600">
            {type === 'sell' ? 'Precio:' : 'Precio máximo:'}
          </span>
          <span className="font-medium ml-2">
            €{'pricePerTicket' in queue ? queue.pricePerTicket : queue.maxPricePerTicket}
            {queue.ticketCount > 1 ? '/u' : ''}
          </span>
        </div>
        <div>
          <span className="text-gray-600">Fecha:</span>
          <span className="font-medium ml-2">{formatDate(queue.createdAt)}</span>
        </div>
        <div>
          <span className="text-gray-600">Estado:</span>
          <span className="text-success font-medium ml-2">
            {queue.isActive ? 'Activo' : 'Inactivo'}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
        <span className="text-xs text-gray-500">
          Tiempo estimado: <span className="font-medium">
            {queue.position <= 3 ? '1-2 días' : queue.position <= 10 ? '1 semana' : '2-3 semanas'}
          </span>
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => leaveMutation.mutate()}
          disabled={leaveMutation.isPending}
          className="text-error hover:bg-red-50"
        >
          {leaveMutation.isPending ? 'Saliendo...' : 'Salir de la lista'}
        </Button>
      </div>
    </div>
  );
}
