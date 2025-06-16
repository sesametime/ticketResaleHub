import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Ticket, Users, MessageCircle, Shield } from "lucide-react";
import { Link } from "wouter";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Ticket className="text-primary text-2xl" />
              <h1 className="text-xl font-semibold text-gray-900">TicketExchange</h1>
            </div>
            
            <div className="flex space-x-2">
              <Link href="/login">
                <Button variant="outline">
                  Iniciar Sesión
                </Button>
              </Link>
              <Link href="/register">
                <Button>
                  Registrarse
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Marketplace de Entradas Seguro
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Compra y vende entradas de eventos de forma segura con nuestro sistema de listas de espera ordenadas y chat integrado.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          <Card>
            <CardHeader>
              <Ticket className="h-8 w-8 text-primary mb-2" />
              <CardTitle className="text-lg">Listas de Espera</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Sistema justo de colas con orden estricto por tiempo de llegada.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Users className="h-8 w-8 text-secondary mb-2" />
              <CardTitle className="text-lg">Emparejamiento Automático</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Conectamos automáticamente compradores y vendedores cuando hay coincidencias.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <MessageCircle className="h-8 w-8 text-warning mb-2" />
              <CardTitle className="text-lg">Chat Integrado</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Comunícate directamente con otros usuarios para coordinar la venta.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Shield className="h-8 w-8 text-success mb-2" />
              <CardTitle className="text-lg">Seguridad</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Números de teléfono verificados y sistema de reportes integrado.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <Card className="max-w-2xl mx-auto">
            <CardContent className="pt-6">
              <h3 className="text-2xl font-semibold text-gray-900 mb-4">
                ¿Listo para empezar?
              </h3>
              <p className="text-gray-600 mb-6">
                Únete a TicketExchange y empieza a comprar o vender entradas de forma segura.
              </p>
              <div className="flex space-x-4 justify-center">
                <Link href="/register">
                  <Button size="lg">
                    Crear Cuenta
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline">
                    Iniciar Sesión
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
