/* eslint-disable @typescript-eslint/no-unnecessary-condition */
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from '#/ui/sidebar'
import { convexQuery } from '@convex-dev/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { AudioLines, PlusIcon } from 'lucide-react'
import { api } from '../../convex/_generated/api'
import { Spinner } from '#/ui/spinner'
import { BotAvatar } from './bot-avatar'
import { ChatCreateForm } from './chat-create-form'
import { Link } from '@tanstack/react-router'
import { UserButton } from '@clerk/tanstack-react-start'

export function AppSidebar() {
  const { isPending, data: bots } = useSuspenseQuery(
    convexQuery(api.bots.listBots),
  )
  const { data: chats } = useSuspenseQuery(convexQuery(api.chats.listChats))
  return (
    <Sidebar collapsible="icon" className="overflow-hidden">
      <SidebarHeader className="px-4 py-3 group-data-[collapsible=icon]:p-2">
        <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:justify-center">
          <span className="flex min-w-0 items-center gap-2.5 truncate text-sm font-medium tracking-tight group-data-[collapsible=icon]:hidden">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <AudioLines aria-hidden="true" className="size-3.5" />
            </span>
            duet
          </span>
          <SidebarTrigger className="text-sidebar-foreground/40 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground" />
        </div>
      </SidebarHeader>
      <SidebarSeparator className="mx-4 bg-sidebar-border/60" />
      <SidebarContent>
        <SidebarGroup className="py-4">
          <SidebarGroupLabel>Bots</SidebarGroupLabel>
          {isPending ? (
            <div className="flex h-8 items-center px-2">
              <Spinner className="size-4 text-sidebar-foreground/40" />
            </div>
          ) : (
            <div className="mt-1 flex items-center -space-x-1.5 px-2 group-data-[collapsible=icon]:mt-0 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:space-x-0 group-data-[collapsible=icon]:gap-1.5 group-data-[collapsible=icon]:px-0">
              {bots.map((bot) => (
                <BotAvatar
                  key={bot._id}
                  seed={bot.avatar}
                  name={bot.name}
                  className="size-7 rounded-lg ring-2 ring-sidebar transition-transform duration-200 ease-out hover:z-10 hover:-translate-y-0.5"
                />
              ))}
            </div>
          )}
        </SidebarGroup>
        <SidebarSeparator className="mx-4 bg-sidebar-border/60" />
        <SidebarGroup>
          <SidebarGroupLabel>Chats</SidebarGroupLabel>
          <ChatCreateForm>
            <SidebarGroupAction aria-label="New chat" className="right-4">
              <PlusIcon aria-hidden="true" />
            </SidebarGroupAction>
          </ChatCreateForm>
          <SidebarMenu className="mt-1 gap-0.5 group-data-[collapsible=icon]:hidden">
            {chats.map((chat) => (
              <SidebarMenuItem key={chat._id}>
                <SidebarMenuButton
                  render={
                    <Link to="/chats/$chatId" params={{ chatId: chat._id }} />
                  }
                  className="h-8 gap-2.5 px-2 text-[0.8125rem] text-sidebar-foreground/80 transition-colors hover:text-sidebar-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:font-medium data-[status=active]:text-sidebar-accent-foreground"
                  tooltip={chat.title}
                >
                  <BotAvatar
                    seed={chat._id}
                    name={chat.title}
                    className="size-5 shrink-0 rounded-md ring-1 ring-sidebar-border/70"
                  />
                  <span>{chat.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border/60 px-4 py-3 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:p-2">
        <UserButton />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
