import { ART_H, ART_W, type ArtEl, type CardDesign, type PassCtx } from '@/lib/pass';
import { Art, Scaled } from './Art';
import { BannerEditLayer } from './EditLayer';

/** The artwork with the editing layer on top, sized by its parent box. */
export function EditLayerWrap({
  design,
  ctx,
  selectedId,
  onSelect,
  onChange,
  onCommit,
  onDelete,
  showZones,
}: {
  design: CardDesign;
  ctx: PassCtx;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onChange: (id: string, p: Partial<ArtEl>) => void;
  onCommit: () => void;
  onDelete: (id: string) => void;
  showZones: boolean;
}) {
  return (
    <div className="relative h-full w-full">
      <div className="h-full w-full overflow-hidden rounded-[20px] shadow-2xl ring-1 ring-white/10">
        <Scaled width={ART_W} height={ART_H}>
          <Art design={design} ctx={ctx} />
        </Scaled>
      </div>
      <div className="absolute inset-0">
        <BannerEditLayer elements={design.art.elements} selectedId={selectedId} onSelect={onSelect} onChange={onChange} onCommit={onCommit} onDelete={onDelete} showZones={showZones} />
      </div>
    </div>
  );
}
