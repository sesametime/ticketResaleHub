import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Ticket, Users, ShoppingCart } from "lucide-react";
import { EventWithCounts } from "@/types";

interface EventCardProps {
  event: EventWithCounts;
  onSell: () => void;
  onBuy: () => void;
}

export default function EventCard({ event, onSell, onBuy }: EventCardProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getImageUrl = () => {
    return event.imageUrl || 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&h=200';
  };

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <img 
        src={getImageUrl()}
        alt={event.title}
        className="w-full h-48 object-cover" 
      />
      
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-3">
          <Badge className="bg-blue-100 text-blue-800">
            Evento
          </Badge>
          <span className="text-sm text-gray-500">
            {formatDate(event.date)}
          </span>
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {event.title}
        </h3>
        <p className="text-gray-600 text-sm mb-3">
          {event.venue}
        </p>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Ticket className="text-primary h-4 w-4" />
            <span className="text-sm font-medium">{event.availableTickets} entradas</span>
            <span className="text-xs text-gray-500">disponibles</span>
          </div>
          {event.price && (
            <span className="text-lg font-semibold text-gray-900">
              €{event.price}
            </span>
          )}
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">En lista de venta:</span>
            <span className="font-medium text-secondary">
              {event.sellersCount} personas
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">En lista de compra:</span>
            <span className="font-medium text-warning">
              {event.buyersCount} personas
            </span>
          </div>
        </div>

        <div className="flex space-x-2">
          <Button 
            onClick={onSell}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium"
            size="sm"
          >
            <Users className="mr-1 h-4 w-4" />
            Vender
          </Button>
          <Button 
            onClick={onBuy}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium"
            size="sm"
          >
            <ShoppingCart className="mr-1 h-4 w-4" />
            Comprar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
