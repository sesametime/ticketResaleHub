import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ArrowLeft } from "lucide-react";

export default function LoginError() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Card className="max-w-lg mx-auto">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <AlertTriangle className="h-12 w-12 text-error" />
          </div>
          <CardTitle className="text-xl">Error de Autenticación</CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-gray-600">
            Hubo un problema con el proceso de inicio de sesión. Esto puede ocurrir por:
          </p>
          <ul className="text-left text-sm text-gray-600 space-y-2">
            <li>• Configuración incorrecta de OAuth</li>
            <li>• URL de callback no autorizada</li>
            <li>• Problemas temporales del servidor</li>
          </ul>
          <div className="flex space-x-3 pt-4">
            <Button 
              variant="outline" 
              onClick={() => window.location.href = '/'}
              className="flex-1"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver al Inicio
            </Button>
            <Button 
              onClick={() => window.location.href = '/api/auth/google'}
              className="flex-1 bg-primary hover:bg-blue-700 text-white"
            >
              Intentar de Nuevo
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}