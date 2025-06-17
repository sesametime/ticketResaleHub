import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { isUnauthorizedError } from "@/lib/authUtils";
import { EventWithCounts } from "@/types";
import { Clock } from "lucide-react";

const buySchema = z.object({
  ticketCount: z.string().min(1, "Número de entradas requerido"),
  maxPricePerTicket: z.string().min(1, "Precio máximo requerido"),
  phone: z.string().min(1, "Número de teléfono requerido"),
});

type BuyFormData = z.infer<typeof buySchema>;

interface BuyTicketModalProps {
  open: boolean;
  onClose: () => void;
  event: EventWithCounts | null;
}

export default function BuyTicketModal({ open, onClose, event }: BuyTicketModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<BuyFormData>({
    resolver: zodResolver(buySchema),
    defaultValues: {
      ticketCount: "1",
      maxPricePerTicket: "",
      phone: user?.phone || "",
    },
  });

  const buyMutation = useMutation({
    mutationFn: async (data: BuyFormData) => {
      if (!event) throw new Error("No event selected");
      
      const buyData = {
        eventId: event.id,
        ticketCount: parseInt(data.ticketCount),
        maxPricePerTicket: parseFloat(data.maxPricePerTicket),
        phone: data.phone,
      };
      
      await apiRequest('POST', '/api/buy-queue', buyData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/queues'] });
      queryClient.invalidateQueries({ queryKey: ['/api/chats'] });
      toast({
        title: "Añadido a la lista de compra",
        description: "Se buscará automáticamente una coincidencia con vendedores disponibles.",
      });
      form.reset();
      onClose();
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "No se pudo añadir a la lista de compra.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: BuyFormData) => {
    buyMutation.mutate(data);
  };

  if (!event) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Buscar Entradas para Comprar</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Evento</label>
              <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{event.title}</p>
            </div>

            <FormField
              control={form.control}
              name="ticketCount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Número de entradas buscadas</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar cantidad" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="1">1 entrada</SelectItem>
                      <SelectItem value="2">2 entradas</SelectItem>
                      <SelectItem value="3">3 entradas</SelectItem>
                      <SelectItem value="4">4 entradas</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="maxPricePerTicket"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Precio máximo por entrada (€)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="300" 
                      min="1" 
                      step="0.01"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Número de teléfono</FormLabel>
                  <FormControl>
                    <Input 
                      type="tel" 
                      placeholder="+34 666 123 456" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Alert className="bg-orange-50 border-orange-200">
              <Clock className="h-4 w-4 text-warning" />
              <AlertDescription>
                <p className="font-medium mb-1">Proceso de compra:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Serás añadido a la lista de espera de compra</li>
                  <li>Cuando llegue tu turno, se buscará automáticamente</li>
                  <li>Se creará un chat con los vendedores disponibles</li>
                </ul>
              </AlertDescription>
            </Alert>

            <div className="flex space-x-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={buyMutation.isPending}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium"
              >
                {buyMutation.isPending ? 'Añadiendo...' : 'Añadir a Lista de Compra'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
