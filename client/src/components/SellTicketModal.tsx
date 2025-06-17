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
import { Info } from "lucide-react";

const sellSchema = z.object({
  ticketCount: z.string().min(1, "Número de entradas requerido"),
  pricePerTicket: z.string().min(1, "Precio por entrada requerido"),
  phone: z.string().min(1, "Número de teléfono requerido"),
});

type SellFormData = z.infer<typeof sellSchema>;

interface SellTicketModalProps {
  open: boolean;
  onClose: () => void;
  event: EventWithCounts | null;
}

export default function SellTicketModal({ open, onClose, event }: SellTicketModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<SellFormData>({
    resolver: zodResolver(sellSchema),
    defaultValues: {
      ticketCount: "1",
      pricePerTicket: "",
      phone: user?.phone || "",
    },
  });

  const sellMutation = useMutation({
    mutationFn: async (data: SellFormData) => {
      if (!event) throw new Error("No event selected");
      
      const sellData = {
        eventId: event.id,
        ticketCount: parseInt(data.ticketCount),
        pricePerTicket: parseFloat(data.pricePerTicket),
        phone: data.phone,
      };
      
      await apiRequest('POST', '/api/sell-queue', sellData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/queues'] });
      toast({
        title: "Añadido a la lista de venta",
        description: "Has sido añadido a la lista de espera de venta exitosamente.",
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
        description: "No se pudo añadir a la lista de venta.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: SellFormData) => {
    sellMutation.mutate(data);
  };

  if (!event) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Añadir Entradas para Vender</DialogTitle>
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
                  <FormLabel>Número de entradas</FormLabel>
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
              name="pricePerTicket"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Precio por entrada (€)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="120" 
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

            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium mb-1">Información importante:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Serás añadido a la lista de espera de venta</li>
                  <li>El orden es estricto por tiempo de llegada</li>
                  <li>Tu teléfono será compartido con los compradores</li>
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
                disabled={sellMutation.isPending}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium"
              >
                {sellMutation.isPending ? 'Añadiendo...' : 'Añadir a Lista de Venta'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
