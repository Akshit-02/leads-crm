"use client";

import {
  GlobalOutlined,
  InstagramOutlined,
  LinkedinOutlined,
} from "@ant-design/icons";
import { Alert, Form, Input, Select } from "antd";
import { useMemo } from "react";
import type { CompanyInput } from "@/lib/companies";
import { suggestions } from "@/lib/filters";
import { domainOf, withScheme } from "@/lib/format";
import { COMPANIES, type CompanyRow } from "@/lib/lists";
import { INDUSTRIES, labelOf, TECH_STACKS, type Option } from "@/lib/options";
import { EMAIL, PHONE, valueOf } from "@/lib/values";
import { SuggestInput } from "./bits";
import { useData } from "./DataProvider";
import { FormDrawer, StatusField, urlRule } from "./FormDrawer";
import type { FormProps } from "./ListView";

type FormValues = {
  [K in keyof CompanyInput]?: NonNullable<CompanyInput[K]>;
};

const eachMatches = (pattern: RegExp, what: string) => ({
  validator: (_: unknown, values: string[] = []) => {
    const bad = values.filter((v) => !pattern.test(v.trim()));
    return bad.length
      ? Promise.reject(new Error(`Not a valid ${what}: ${bad.join(", ")}`))
      : Promise.resolve();
  },
});

const clean = (values: string[] = []) => [
  ...new Set(values.map((v) => v.trim()).filter(Boolean)),
];

type SuggestKey =
  | "industry"
  | "websiteTechStack"
  | "city"
  | "state"
  | "country";

/** Empty text, not undefined, so that clearing a field is saved. */
const toInput = (
  v: FormValues,
  options: Record<SuggestKey, Option[]>,
): CompanyInput => ({
  name: v.name?.trim() ?? "",
  website: withScheme(v.website),
  websiteTechStack: valueOf(v.websiteTechStack, options.websiteTechStack),
  emails: clean(v.emails),
  phones: clean(v.phones),
  city: valueOf(v.city, options.city),
  state: valueOf(v.state, options.state),
  country: valueOf(v.country, options.country),
  industry: valueOf(v.industry, options.industry),
  products: v.products?.trim() ?? "",
  targetAudience: v.targetAudience?.trim() ?? "",
  description: v.description?.trim() ?? "",
  instagramUrl: withScheme(v.instagramUrl),
  linkedinUrl: withScheme(v.linkedinUrl),
  status: v.status ?? "NEW",
  customNote: v.customNote?.trim() ?? "",
});

export function CompanyForm({
  open,
  record: company,
  onClose,
}: FormProps<CompanyRow>) {
  const { companies } = useData();
  const [form] = Form.useForm<FormValues>();

  const options = useMemo(() => {
    const { facets } = COMPANIES;
    return {
      industry: suggestions(companies.rows, facets.industry, INDUSTRIES),
      websiteTechStack: suggestions(companies.rows, facets.tech, TECH_STACKS),
      country: suggestions(companies.rows, facets.country),
      state: suggestions(companies.rows, facets.state),
      city: suggestions(companies.rows, facets.city),
    };
  }, [companies.rows]);

  const domain = domainOf(withScheme(Form.useWatch("website", form)));
  const duplicate = domain
    ? companies.rows.find(
        (c) => c.id !== company?.id && domainOf(c.website) === domain,
      )
    : undefined;

  const initialValues = company
    ? {
        ...company,
        industry: labelOf(company.industry ?? ""),
        websiteTechStack: labelOf(company.websiteTechStack ?? ""),
      }
    : { status: "NEW" };

  return (
    <FormDrawer
      open={open}
      form={form}
      noun="company"
      editing={Boolean(company)}
      initialValues={initialValues}
      onClose={onClose}
      onSave={async (values) => {
        const input = toInput(values, options);
        const saved = company
          ? await companies.update(company.id, input)
          : await companies.create(input);
        return saved.name;
      }}
    >
      <Form.Item
        name="name"
        label="Name"
        rules={[{ required: true, whitespace: true, message: "Enter a name" }]}
      >
        <Input autoFocus={!company} placeholder="Company name" />
      </Form.Item>
      <Form.Item name="website" label="Website" rules={[urlRule]}>
        <Input prefix={<GlobalOutlined />} placeholder="example.com" />
      </Form.Item>
      {duplicate && (
        <Alert
          className="form-alert"
          type="warning"
          showIcon
          title={`${duplicate.name || "Another company"} already uses ${domain}.`}
        />
      )}
      <div className="form-grid">
        <Form.Item name="industry" label="Industry">
          <SuggestInput
            options={options.industry}
            placeholder="Choose or type"
          />
        </Form.Item>
        <Form.Item name="websiteTechStack" label="Website tech stack">
          <SuggestInput
            options={options.websiteTechStack}
            placeholder="Choose or type"
          />
        </Form.Item>
      </div>
      <StatusField statuses={COMPANIES.statuses} />

      <h3 className="form-heading">About</h3>
      <Form.Item name="description" label="Description">
        <Input.TextArea
          autoSize={{ minRows: 3, maxRows: 10 }}
          placeholder="What the brand or website is about"
        />
      </Form.Item>
      <Form.Item name="products" label="What they sell">
        <Input placeholder="Cotton kurtas, sarees, dupattas" />
      </Form.Item>
      <Form.Item name="targetAudience" label="Target audience">
        <Input placeholder="Women aged 25 to 45 in metro cities" />
      </Form.Item>

      <h3 className="form-heading">Contact</h3>
      <Form.Item
        name="emails"
        label="Emails"
        extra="Press Enter after each one, or paste a list."
        rules={[eachMatches(EMAIL, "email")]}
      >
        <Select
          mode="tags"
          open={false}
          suffix={null}
          tokenSeparators={[",", ";", " ", "\n"]}
          placeholder="hello@example.com"
        />
      </Form.Item>
      <Form.Item
        name="phones"
        label="Phones"
        extra="Press Enter after each one, or paste a list."
        rules={[eachMatches(PHONE, "phone number")]}
      >
        <Select
          mode="tags"
          open={false}
          suffix={null}
          tokenSeparators={[",", ";", "\n"]}
          placeholder="+91 98765 43210"
        />
      </Form.Item>
      <div className="form-grid">
        <Form.Item name="linkedinUrl" label="LinkedIn URL" rules={[urlRule]}>
          <Input
            prefix={<LinkedinOutlined />}
            placeholder="linkedin.com/company/name"
          />
        </Form.Item>
        <Form.Item name="instagramUrl" label="Instagram URL" rules={[urlRule]}>
          <Input
            prefix={<InstagramOutlined />}
            placeholder="instagram.com/name"
          />
        </Form.Item>
      </div>

      <h3 className="form-heading">Location</h3>
      <div className="form-grid three">
        <Form.Item name="city" label="City">
          <SuggestInput options={options.city} placeholder="City" />
        </Form.Item>
        <Form.Item name="state" label="State">
          <SuggestInput options={options.state} placeholder="State" />
        </Form.Item>
        <Form.Item name="country" label="Country">
          <SuggestInput options={options.country} placeholder="Country" />
        </Form.Item>
      </div>

      <h3 className="form-heading">Note</h3>
      <Form.Item name="customNote" label="Custom note">
        <Input.TextArea
          autoSize={{ minRows: 4, maxRows: 12 }}
          placeholder="Anything worth remembering about this company"
        />
      </Form.Item>
    </FormDrawer>
  );
}
