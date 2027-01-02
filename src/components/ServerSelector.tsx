import React from 'react';
import { StreamingServer, STREAMING_SERVERS } from '@/services/streaming';
import { cn } from '@/lib/utils';

interface ServerSelectorProps {
  currentServer: StreamingServer;
  onSelectServer: (server: StreamingServer) => void;
  className?: string;
  size?: 'sm' | 'default';
}

export const ServerSelector: React.FC<ServerSelectorProps> = ({
  currentServer,
  onSelectServer,
  className,
  size = 'default',
}) => {
  const server1 = STREAMING_SERVERS[0];
  const server2 = STREAMING_SERVERS[1];
  const isServer2 = currentServer === server2.id;
  const activeServer = isServer2 ? server2 : server1;
  const nextServer = isServer2 ? server1 : server2;
  const isSmall = size === 'sm';

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <span className="text-xs font-semibold text-muted-foreground">
        Server:
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={isServer2}
        aria-label={`Server streaming: ${activeServer.label}. Klik untuk pindah ke ${nextServer.label}`}
        onClick={() => onSelectServer(nextServer.id)}
        className={cn(
          'relative inline-flex shrink-0 cursor-pointer items-center rounded-full border p-[3px] transition-colors duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          isSmall ? 'h-8 w-[112px]' : 'h-9 w-[122px]',
          isServer2
            ? 'bg-primary border-primary shadow-sm shadow-primary/25 text-primary-foreground'
            : 'bg-muted/90 border-border hover:border-primary/50 text-foreground'
        )}
      >
        <span
          className={cn(
            'pointer-events-none absolute inset-y-0 flex items-center justify-center whitespace-nowrap font-semibold leading-none tracking-tight select-none transition-opacity duration-200',
            isSmall ? 'text-[11px]' : 'text-xs',
            isServer2
              ? isSmall
                ? 'left-2 right-[28px]'
                : 'left-2 right-[32px]'
              : isSmall
                ? 'left-[28px] right-2'
                : 'left-[32px] right-2'
          )}
        >
          {activeServer.label}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none flex items-center justify-center rounded-full shadow-sm transition-transform duration-300 ease-out',
            isSmall ? 'h-6 w-6' : 'h-7 w-7',
            isServer2
              ? isSmall
                ? 'translate-x-[80px] bg-white'
                : 'translate-x-[86px] bg-white'
              : 'translate-x-0 bg-primary'
          )}
        >
          <span
            className={cn(
              'rounded-full transition-colors duration-300',
              isSmall ? 'h-2 w-2' : 'h-2.5 w-2.5',
              isServer2 ? 'bg-primary' : 'bg-primary-foreground'
            )}
          />
        </span>
      </button>
    </div>
  );
};
