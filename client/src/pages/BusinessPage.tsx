import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface BusinessPageProps {
  businessId?: string;
  onBack: () => void;
}

export default function BusinessPage({ businessId, onBack }: BusinessPageProps) {
  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-background/95 backdrop-blur-sm">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="rounded-lg"
          data-testid="button-back"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-lg font-semibold">Business</h1>
          <p className="text-xs text-muted-foreground">Your business details</p>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-4">
        <div className="max-w-2xl mx-auto">
          <div className="rounded-lg border border-muted-foreground/20 p-8 text-center">
            <p className="text-muted-foreground">Business content coming soon...</p>
          </div>
        </div>
      </main>
    </div>
  );
}
