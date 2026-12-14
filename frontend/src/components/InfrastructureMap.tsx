import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, ZoomControl } from 'react-leaflet';
import type { Asset, AssetStatus, DependencyEdge } from '../types';

interface Props {
  nodes: Asset[];
  edges: DependencyEdge[];
  statuses?: Record<string, AssetStatus>;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const typeColors: Record<string, string> = {
  substation: '#f5b942',
  water_pump: '#36b7d5',
  water_zone: '#4f9cf7',
  hospital: '#e779a7',
};

export default function InfrastructureMap({ nodes, edges, statuses = {}, selectedId, onSelect }: Props) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return (
    <MapContainer center={[13.061, 80.252]} zoom={12} scrollWheelZoom zoomControl={false} className="city-map">
      <ZoomControl position="bottomright" />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {edges.map((edge, index) => {
        const source = byId.get(edge.from);
        const target = byId.get(edge.to);
        if (!source || !target) return null;
        const broken = statuses[source.id] === 'failed' || statuses[target.id] === 'failed';
        return (
          <Polyline
            key={`${edge.from}-${edge.to}-${index}`}
            positions={[[source.lat, source.lon], [target.lat, target.lon]]}
            pathOptions={{ color: broken ? '#ef5968' : '#85a7c2', weight: broken ? 4 : 2, opacity: broken ? 0.95 : 0.52, dashArray: edge.group === 'water' ? '5 7' : undefined }}
          />
        );
      })}
      {nodes.map((node) => {
        const status = statuses[node.id] || 'operational';
        const color = status === 'failed' ? '#ef5968' : status === 'protected' ? '#55c99a' : typeColors[node.type];
        return (
          <CircleMarker
            key={node.id}
            center={[node.lat, node.lon]}
            radius={selectedId === node.id ? 10 : 7}
            eventHandlers={{ click: () => onSelect(node.id) }}
            pathOptions={{ color: selectedId === node.id ? '#ffffff' : color, weight: selectedId === node.id ? 3 : 2, fillColor: color, fillOpacity: 0.92 }}
          >
            <Popup>
              <strong>{node.name}</strong><br />
              {node.id} · {node.type.replace('_', ' ')}<br />
              Status: {status}
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
