'use client';

import { useActivities } from "./convex/useActivities";
import { useDeals } from "./convex/useDeals";
import { useContacts } from "./convex/useContacts";

export function useActivitiesPage() {
  const activitiesResponse = useActivities({ limit: 50 });
  const dealsResponse = useDeals();
  const contactsResponse = useContacts();

  const deals = (dealsResponse?.data ?? []).map((deal) => ({
    id: deal._id,
    name: deal.name,
  }));

  const contacts = (contactsResponse?.data ?? []).map((contact) => ({
    id: contact._id,
    name: contact.name,
  }));

  const activities = (activitiesResponse?.data ?? [])
    .filter((activity) => activity.user !== null)
    .map((activity) => ({
      id: String(activity._id),
      type: activity.type,
      subject: activity.subject,
      description: activity.description ?? '',
      outcome: activity.outcome,
      duration: activity.duration,
      occurredAt: typeof activity.occurredAt === 'number' 
        ? new Date(activity.occurredAt).toISOString() 
        : activity.occurredAt,
      editedAt: activity.editedAt 
        ? new Date(activity.editedAt).toISOString() 
        : undefined,
      deletedAt: activity.deletedAt 
        ? new Date(activity.deletedAt).toISOString() 
        : undefined,
      user: {
        id: String(activity.user!.id),
        name: activity.user!.name,
        avatarUrl: activity.user!.avatarUrl,
      },
      deal: activity.deal ? { id: String(activity.deal.id), name: activity.deal.name } : undefined,
      contact: activity.contact ? { id: String(activity.contact.id), name: activity.contact.name } : undefined,
      account: activity.account ? { id: String(activity.account.id), name: activity.account.name } : undefined,
      lead: activity.lead ? { id: String(activity.lead.id), name: activity.lead.name } : undefined,
    }));

  const isLoading = activitiesResponse === undefined || dealsResponse === undefined || contactsResponse === undefined;

  return {
    activities,
    deletedActivities: [],
    deals,
    contacts,
    isLoading,
    error: null,
    mutateActivities: () => {},
  };
}
