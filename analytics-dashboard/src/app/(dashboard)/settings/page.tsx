import { SheetConnector } from "@/components/sheets/SheetConnector";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold text-text-primary">Ajustes</h1>
      <section className="card-base p-4 md:p-6">
        <h2 className="text-sm font-medium text-text-primary mb-3">
          Conectar Google Sheet
        </h2>
        <SheetConnector />
      </section>
    </div>
  );
}
