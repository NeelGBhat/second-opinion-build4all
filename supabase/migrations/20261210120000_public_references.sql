-- Second Opinion · public reference tables (read-only to clients).
-- Public references only: no patient, bill, analysis, session or analytics tables, ever.
-- Every source table carries manifest_id + an effective interval. Codes are restricted to the public allowlist
-- (HCPCS Level II: one letter A–C/E–V + four digits). CPT/CDT can never be inserted here.

create domain public.hcpcs_l2 as text check (value ~ '^[A-CE-V][0-9]{4}$');

create table public.reference_manifests (
  manifest_id  text primary key,
  snapshot_id  text not null unique,
  scope        text not null check (scope = 'public'),
  loaded_at    timestamptz not null default now()
);

create table public.reference_sources (
  source_id       text primary key,
  manifest_id     text not null references public.reference_manifests on delete cascade,
  family          text not null check (family in ('HOSPITAL_MRF','ASP','NCCI_MUE_OPH','NCCI_PTP_OPH','OPPS_ADDB')),
  publisher       text not null,
  title           text not null,
  page_url        text,
  download_url    text,
  retrieved_utc   timestamptz,
  effective_start date,
  effective_end   date,
  version         text,
  sha256          text,
  license_status  text not null
);

create table public.hospitals (
  manifest_id      text not null references public.reference_manifests on delete cascade,
  facility_id      text not null,
  name             text not null,
  address          text not null,
  mrf_last_updated date not null,
  source_id        text not null references public.reference_sources,
  effective_start  date not null,
  effective_end    date,
  primary key (manifest_id, facility_id)
);

-- One row per published item. Duplicate candidates for the same match key are KEPT: the engine abstains on ambiguity.
create table public.hospital_charges (
  id                  bigint generated always as identity primary key,
  manifest_id         text not null references public.reference_manifests on delete cascade,
  source_id           text not null references public.reference_sources,
  facility_id         text not null,
  item_key            text not null,
  cdm                 text not null,
  code_system         text not null default 'HCPCS' check (code_system = 'HCPCS'),
  hcpcs               public.hcpcs_l2 not null,
  description         text not null,
  setting             text not null check (setting in ('outpatient','both')),
  modifiers           text not null default '',
  drug_unit           text,
  drug_unit_type      text,
  gross_cents         bigint check (gross_cents >= 0),
  cash_cents          bigint check (cash_cents >= 0),
  min_cents           bigint check (min_cents >= 0),
  max_cents           bigint check (max_cents >= 0),
  inconsistent_fields text[] not null default '{}',
  source_lines        integer[] not null default '{}',
  mrf_version         text,
  effective_start     date not null,
  effective_end       date,
  foreign key (manifest_id, facility_id) references public.hospitals (manifest_id, facility_id)
);
create index hospital_charges_match_idx on public.hospital_charges
  (manifest_id, facility_id, code_system, hcpcs, setting, drug_unit, drug_unit_type, modifiers);

create table public.medicare_rates (
  manifest_id         text not null references public.reference_manifests on delete cascade,
  source_id           text not null references public.reference_sources,
  hcpcs               public.hcpcs_l2 not null,
  basis               text not null check (basis in ('OPPS','ASP')),
  status_indicator    text,
  separately_payable  boolean,
  payment_mills       bigint not null check (payment_mills >= 0),
  unit                text not null,
  component           text not null check (component in ('facility','drug')),
  effective_start     date not null,
  effective_end       date not null,
  primary key (manifest_id, hcpcs, basis, component, effective_start)
);

create table public.ncci_mue (
  manifest_id      text not null references public.reference_manifests on delete cascade,
  source_id        text not null references public.reference_sources,
  hcpcs            public.hcpcs_l2 not null,
  mue_value        integer not null check (mue_value >= 0),
  mai              smallint not null check (mai in (1,2,3)),
  rationale        text,
  effective_start  date not null,
  effective_end    date not null,
  primary key (manifest_id, hcpcs, effective_start)
);
create index ncci_mue_code_date_idx on public.ncci_mue (hcpcs, effective_start, effective_end);

create table public.ncci_ptp (
  manifest_id        text not null references public.reference_manifests on delete cascade,
  source_id          text not null references public.reference_sources,
  column1            public.hcpcs_l2 not null,
  column2            public.hcpcs_l2 not null,
  modifier_indicator smallint not null check (modifier_indicator in (0,1,9)),
  effective_start    date not null,
  deletion_date      date,
  rationale          text,
  primary key (manifest_id, column1, column2, effective_start)
);
create index ncci_ptp_pair_idx on public.ncci_ptp (column1, column2);

-- Row level security: anyone may read; nobody but the owner/service role may write.
do $$
declare t text;
begin
  foreach t in array array['reference_manifests','reference_sources','hospitals','hospital_charges','medicare_rates','ncci_mue','ncci_ptp'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_public_read', t);
  end loop;
end $$;
revoke all on all sequences in schema public from anon, authenticated;
